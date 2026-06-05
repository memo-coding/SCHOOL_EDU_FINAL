"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { LoadingSpinner } from "@/components/shared"
import { useAppSelector } from "@/store/hooks"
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
    MessageSquare, Send, ChevronLeft, Palette, FileText, BarChart2
} from "lucide-react"
import { cn } from "@/lib/utils"
import { OwnerChatArea } from "@/components/chat"
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip as RechartsTooltip, CartesianGrid } from "recharts"

const PLAN_LABELS = { free: "Free", basic: "Basic", premium: "Premium", unlimited: "Unlimited" }

// Mock Data for the chart demonstration
const CHART_DATA = [
  { name: "Jan", revenue: 1200 },
  { name: "Feb", revenue: 1900 },
  { name: "Mar", revenue: 1500 },
  { name: "Apr", revenue: 2200 },
  { name: "May", revenue: 2800 },
  { name: "Jun", revenue: 3100 },
]

function BroadcastDialog({ open, onOpenChange, organizations = [] }) {
    const [form, setForm] = useState({ titleEn: "", titleAr: "", messageEn: "", messageAr: "", type: "info", org_id: "all" });
    const [sending, setSending] = useState(false);

    const handleSend = async () => {
        setSending(true);
        try {
            await api.post("/notifications/system", form);
            onOpenChange(false);
            setForm({ titleEn: "", titleAr: "", messageEn: "", messageAr: "", type: "info", org_id: "all" });
        } catch (err) {
            console.error(err);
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

function ConfirmDeleteDialog({ org, open, onOpenChange, onConfirm }) {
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

function AddOrgDialog({ open, onOpenChange, plans, onOrgCreated }) {
    const [form, setForm] = useState({ name: "", plan_id: "", admin_username: "", admin_email: "", admin_password: "", admin_first_name: "", admin_last_name: "" })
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
                admin_last_name: form.admin_last_name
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
                setForm({ name: "", plan_id: "", admin_username: "", admin_email: "", admin_password: "", admin_first_name: "", admin_last_name: "" })
            }
        } catch (err) {
            console.error(err)
        } finally {
            setCreating(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) setForm({ name: "", plan_id: "", admin_username: "", admin_email: "", admin_password: "", admin_first_name: "", admin_last_name: "" }) }}>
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

function RecordPaymentDialog({ open, onOpenChange, orgId, orgName, onPaymentRecorded }) {
    const [form, setForm] = useState({ amount: "", payment_method: "cash", notes: "", receipt_image: "" })
    const [subs, setSubs] = useState([])
    const [selectedSub, setSelectedSub] = useState("")
    const [recording, setRecording] = useState(false)
    const [errors, setErrors] = useState({})

    useEffect(() => {
        if (open && orgId) {
            api.get(`/subscriptions/org/${orgId}/history`).then(r => {
                if (r.data.success) setSubs(r.data.data.filter(s => ["active", "expired", "suspended"].includes(s.status)))
            }).catch(() => {})
        }
    }, [open, orgId])

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => setForm({ ...form, receipt_image: reader.result });
            reader.readAsDataURL(file);
        }
    }

    const handleRecord = async () => {
        const newErrors = {}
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
            }
        } catch (err) {
            console.error(err)
        } finally {
            setRecording(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) { setForm({ amount: "", payment_method: "cash", notes: "", receipt_image: "" }); setSelectedSub(""); setErrors({}) } }}>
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

function RenewSubscriptionDialog({ open, onOpenChange, subscription, onRenewed }) {
    const [form, setForm] = useState({ payment_method: "cash", receipt_image: "" })
    const [renewing, setRenewing] = useState(false)

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => setForm({ ...form, receipt_image: reader.result });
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
        } catch (err) {
            console.error(err)
        } finally {
            setRenewing(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) setForm({ payment_method: "cash", receipt_image: "" }) }}>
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

function StatCard({ title, value, sub, icon: Icon, trend, trendUp, colorClass = "text-primary" }) {
    return (
        <Card className="relative overflow-hidden group hover:shadow-md transition-all duration-500">
            <div className={cn("absolute -top-4 -right-4 p-4 opacity-10 group-hover:opacity-20 transition-all duration-500 transform group-hover:scale-110 group-hover:rotate-12", colorClass)}>
                <Icon className="w-32 h-32" style={{ color: '#ffffff' }} />
            </div>
            <CardContent className="p-6 relative z-10">
                <div className="flex items-center justify-between mb-4">
                    <p className="text-sm font-semibold uppercase tracking-wider" style={{ color: '#9ca3af' }}>{title}</p>
                    <div className="p-2 rounded-xl bg-white/10 shadow-sm border border-white/10 backdrop-blur-md">
                        <Icon className="h-5 w-5" style={{ color: '#ffffff' }} />
                    </div>
                </div>
                <div className="space-y-1">
                    <h3 className="text-3xl font-extrabold tracking-tight" style={{ color: '#ffffff' }}>{value}</h3>
                    <div className="flex items-center text-xs gap-2 mt-2">
                        {trend && (
                            <span className={cn("inline-flex items-center gap-1 font-bold rounded-full px-2.5 py-0.5 backdrop-blur-md", trendUp ? "bg-emerald-500/20" : "bg-red-500/20")} style={{ color: trendUp ? '#34d399' : '#f87171' }}>
                                {trendUp ? <TrendingUp className="h-3.5 w-3.5" /> : null}
                                {trend}
                            </span>
                        )}
                        <span className="font-medium" style={{ color: '#d1d5db' }}>{sub}</span>
                    </div>
                </div>
            </CardContent>
        </Card>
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

export default function OwnerDashboardPage() {
    const router = useRouter()
    const { user, token, initialized } = useAppSelector((state) => state.auth)
    const [activeTab, setActiveTab] = useState("overview")
    const handleTabChange = (tab: string) => {
        setActiveTab(tab)
    }
    const [stats, setStats] = useState(null)
    const [organizations, setOrganizations] = useState([])
    const [subscriptions, setSubscriptions] = useState([])
    const [payments, setPayments] = useState([])
    const [plans, setPlans] = useState([])
    const [loading, setLoading] = useState(true)
    const [actionLoading, setActionLoading] = useState(null)
    const [deleteTarget, setDeleteTarget] = useState(null)
    const [addOrgOpen, setAddOrgOpen] = useState(false)
    const [broadcastOpen, setBroadcastOpen] = useState(false)
    const [payTarget, setPayTarget] = useState(null)
    const [renewTarget, setRenewTarget] = useState(null)
    const [searchQuery, setSearchQuery] = useState("")
    const [selectedPlan, setSelectedPlan] = useState("all")
    const [subSearchQuery, setSubSearchQuery] = useState("")
    const [subStatusFilter, setSubStatusFilter] = useState("all")
    const [copiedId, setCopiedId] = useState(null)
    const [editPlanTarget, setEditPlanTarget] = useState(null)
    const [cancelTarget, setCancelTarget] = useState<string | null>(null)
    const [paySearchQuery, setPaySearchQuery] = useState("")
    const [payStatusFilter, setPayStatusFilter] = useState("all")
    const [payMethodFilter, setPayMethodFilter] = useState("all")
    const [orgStatusFilter, setOrgStatusFilter] = useState("all")
    // Messaging state
    const [conversations, setConversations] = useState([])
    const [contacts, setContacts] = useState([])
    const [selectedContact, setSelectedContact] = useState<any>(null)
    const [chatMessages, setChatMessages] = useState([])
    const [chatLoading, setChatLoading] = useState(false)
    const [contactSearch, setContactSearch] = useState("")
    
    // Pagination states
    const [orgPage, setOrgPage] = useState(1)
    const [subPage, setSubPage] = useState(1)
    const [payPage, setPayPage] = useState(1)
    const itemsPerPage = 10

    const fetchData = useCallback(async () => {
        setLoading(true)
        try {
            const [statsRes, orgsRes, subsRes, paymentsRes] = await Promise.all([
                api.get("/organizations/global-stats"),
                api.get("/organizations?limit=100"),
                api.get("/subscriptions/history?limit=100"),
                api.get("/payments/history?limit=100")
            ])
            if (statsRes.data.success) setStats(statsRes.data.data)
            if (orgsRes.data.success) setOrganizations(orgsRes.data.data.organizations || [])
            
            if (subsRes.data.success) {
                const fetchedSubs = subsRes.data.data.subscriptions || [];
                if (fetchedSubs.length === 0) {
                    // Inject temporary dummy data for visualization
                    setSubscriptions([
                        { _id: "sub_1", organization: { _id: "org_1", name: "Al-Andalus International School" }, plan_name: "Premium", status: "active", start_date: "2026-01-01", end_date: "2027-01-01", price: 5000 },
                        { _id: "sub_2", organization: { _id: "org_2", name: "Pioneers Language Academy" }, plan_name: "Basic", status: "expired", start_date: "2025-05-01", end_date: "2026-05-01", price: 2000 },
                        { _id: "sub_3", organization: { _id: "org_3", name: "Future Leaders School" }, plan_name: "Pro", status: "suspended", start_date: "2026-03-15", end_date: "2027-03-15", price: 3500 },
                    ])
                } else {
                    setSubscriptions(fetchedSubs)
                }
            }
            
            if (paymentsRes.data.success) {
                const fetchedPayments = paymentsRes.data.data.payments || [];
                if (fetchedPayments.length === 0) {
                    // Inject temporary dummy data for visualization
                    setPayments([
                        { _id: "pay_789xcz", organization: { _id: "org_1", name: "Al-Andalus International School" }, amount: 5000, payment_method: "bank_transfer", status: "completed", created_at: "2026-01-02T10:30:00Z" },
                        { _id: "pay_456abc", organization: { _id: "org_3", name: "Future Leaders School" }, amount: 3500, payment_method: "credit_card", status: "completed", created_at: "2026-03-15T14:15:00Z" },
                        { _id: "pay_123qwe", organization: { _id: "org_2", name: "Pioneers Language Academy" }, amount: 2000, payment_method: "cash", status: "completed", created_at: "2025-05-01T09:00:00Z" },
                        { _id: "pay_999xyz", organization: { _id: "org_4", name: "Creative Minds Kindergarten" }, amount: 1500, payment_method: "digital_wallet", status: "completed", created_at: "2026-06-01T11:20:00Z" },
                    ])
                } else {
                    setPayments(fetchedPayments)
                }
            }
        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }, [])

    const fetchPlans = useCallback(async () => {
        try {
            const res = await api.get("/subscriptions/plans?all=true")
            if (res.data.success) setPlans(res.data.data)
        } catch (err) { console.error(err) }
    }, [])

    const fetchContactsAndConversations = useCallback(async () => {
        try {
            const [contactsRes, convsRes] = await Promise.all([
                api.get("/messages/contacts"),
                api.get("/messages/conversations")
            ])
            if (contactsRes.data.success) setContacts(contactsRes.data.data)
            if (convsRes.data.success) setConversations(convsRes.data.data)
        } catch (err) { console.error(err) }
    }, [])

    const openChat = useCallback(async (contact: any) => {
        setSelectedContact(contact)
        setChatLoading(true)
        try {
            const res = await api.get(`/messages/conversation/${contact._id}`)
            if (res.data.success) setChatMessages(res.data.data)
        } catch (err) { console.error(err) }
        finally { setChatLoading(false) }
    }, [])



    useEffect(() => {
        if (!initialized) return
        if (!token || user?.role !== "system_owner") {
            router.push("/dashboard")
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

    const handleBlock = async (orgId) => {
        setActionLoading(orgId)
        try {
            const res = await api.patch(`/organizations/${orgId}/block`)
            if (res.data.success) {
                setOrganizations(prev => prev.map(o => o._id === orgId ? { ...o, status: "blocked", subscription_status: "suspended" } : o))
            }
        } catch (err) {
            console.error(err)
        } finally {
            setActionLoading(null)
        }
    }

    const handleUnblock = async (orgId) => {
        setActionLoading(orgId)
        try {
            const res = await api.patch(`/organizations/${orgId}/unblock`)
            if (res.data.success) {
                setOrganizations(prev => prev.map(o => o._id === orgId ? { ...o, status: "active", subscription_status: "active" } : o))
            }
        } catch (err) {
            console.error(err)
        } finally {
            setActionLoading(null)
        }
    }

    const handleApprove = async (orgId) => {
        setActionLoading(orgId)
        try {
            const res = await api.patch(`/organizations/${orgId}/approve`)
            if (res.data.success) {
                setOrganizations(prev => prev.map(o => o._id === orgId ? { ...res.data.data } : o))
            }
        } catch (err) {
            console.error(err)
        } finally {
            setActionLoading(null)
        }
    }

    const handleDelete = async (orgId) => {
        setActionLoading(orgId)
        try {
            const res = await api.delete(`/organizations/${orgId}`, { data: { confirm_name: organizations.find(o => o._id === orgId)?.name } })
            if (res.data.success) {
                setOrganizations(prev => prev.map(o => o._id === orgId ? { ...o, status: "cancelled", deleted_at: new Date().toISOString() } : o))
            }
        } catch (err) {
            console.error(err)
        } finally {
            setActionLoading(null)
            setDeleteTarget(null)
        }
    }

    const handlePlanChange = async (orgId, newPlan) => {
        setActionLoading(orgId)
        try {
            const res = await api.patch(`/organizations/${orgId}`, { subscription_plan: newPlan })
            if (res.data.success) {
                setOrganizations(prev => prev.map(o => o._id === orgId ? { ...o, subscription_plan: newPlan } : o))
            }
        } catch (err) {
            console.error(err)
        } finally {
            setActionLoading(null)
        }
    }

    const handleSuspendSubscription = async (subId) => {
        setActionLoading(subId)
        try {
            const res = await api.patch(`/subscriptions/${subId}/suspend`)
            if (res.data.success) {
                setSubscriptions(prev => prev.map(s => s._id === subId ? { ...s, status: "suspended" } : s))
                toast.success("Subscription suspended")
            }
        } catch (err) {
            toast.error(err.response?.data?.message || "Failed to suspend subscription")
        } finally {
            setActionLoading(null)
        }
    }

    const handleCancelSubscription = async (subId) => {
        setActionLoading(subId)
        try {
            const res = await api.patch(`/subscriptions/${subId}/suspend`)
            if (res.data.success) {
                setSubscriptions(prev => prev.map(s => s._id === subId ? { ...s, status: "cancelled" } : s))
                toast.success("Subscription cancelled")
            }
        } catch (err) {
            toast.error(err.response?.data?.message || "Failed to cancel subscription")
        } finally {
            setActionLoading(null)
        }
    }

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text)
        setCopiedId(text)
        setTimeout(() => setCopiedId(null), 2000)
    }

    const exportToCSV = (data, filename) => {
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
    const exportToPDF = (title: string, headers: string[], rows: string[][], filename: string) => {
        const tableRows = rows.map(row =>
            `<tr>${row.map(cell => `<td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;font-size:13px;color:#374151">${cell || '-'}</td>`).join('')}</tr>`
        ).join('');
        const html = `
            <html><head><title>${title}</title>
            <style>
                body{font-family:sans-serif;padding:24px;color:#111827}
                h1{font-size:22px;font-weight:700;margin-bottom:4px;color:#0070f3}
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
        exportToPDF(
            'Platform Overview Report',
            ['Metric', 'Value'],
            [
                ['Total Organizations', String(stats?.totalOrgs || 0)],
                ['Active Organizations', String(stats?.activeOrgs || 0)],
                ['Pending Approvals', String(organizations.filter(o => o.status === 'pending').length)],
                ['Total Subscriptions', String(stats?.subscriptions?.total || 0)],
                ['Paid Subscriptions', String(stats?.subscriptions?.paid || 0)],
                ['Unpaid Subscriptions', String(stats?.subscriptions?.unpaid || 0)],
                ['Total Revenue', `$${stats?.revenue || 0}`],
                ['Report Date', new Date().toLocaleDateString()],
            ],
            'overview_report.pdf'
        );
    };

    const handleExportOverviewCSV = () => {
        exportToCSV([
            { Metric: 'Total Organizations', Value: stats?.totalOrgs || 0 },
            { Metric: 'Active Organizations', Value: stats?.activeOrgs || 0 },
            { Metric: 'Pending Approvals', Value: organizations.filter(o => o.status === 'pending').length },
            { Metric: 'Total Subscriptions', Value: stats?.subscriptions?.total || 0 },
            { Metric: 'Paid Subscriptions', Value: stats?.subscriptions?.paid || 0 },
            { Metric: 'Unpaid Subscriptions', Value: stats?.subscriptions?.unpaid || 0 },
            { Metric: 'Total Revenue', Value: `$${stats?.revenue || 0}` },
            { Metric: 'Report Date', Value: new Date().toLocaleDateString() },
        ], 'overview_report.csv');
    };

    const filteredOrgs = organizations.filter(o => {
        const matchesSearch = o.name.toLowerCase().includes(searchQuery.toLowerCase()) || o.slug.toLowerCase().includes(searchQuery.toLowerCase())
        const matchesPlan = selectedPlan === "all" || o.subscription_plan === selectedPlan
        const matchesStatus = orgStatusFilter === "all" || o.status === orgStatusFilter
        return matchesSearch && matchesPlan && matchesStatus
    })

    const filteredSubscriptions = subscriptions.filter(sub => {
        const nameMatch = sub.organization?.name?.toLowerCase().includes(subSearchQuery.toLowerCase());
        const statusMatch = subStatusFilter === "all" || sub.status === subStatusFilter;
        return nameMatch && statusMatch;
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
    useEffect(() => setSubPage(1), [subSearchQuery, subStatusFilter]);
    useEffect(() => setPayPage(1), [paySearchQuery, payStatusFilter, payMethodFilter]);

    const getStatusBadge = (status) => {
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

    if (loading) return <div className="min-h-screen flex items-center justify-center bg-background"><LoadingSpinner /></div>

    const pendingCount = organizations.filter(o => o.status === 'pending').length

    const TABS = [
        { id: "overview", label: "Overview", icon: LayoutDashboard },
        { id: "organizations", label: "Organizations", icon: Building2, badge: pendingCount > 0 ? pendingCount : null },
        { id: "subscriptions", label: "Subscriptions", icon: CreditCard },
        { id: "payments", label: "Payments", icon: DollarSign },
        { id: "plans", label: "Plans & Pricing", icon: Wallet },
        { id: "messages", label: "Messages", icon: MessageSquare },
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
                        <Button variant="outline" className="rounded-xl" onClick={handleExportOverviewCSV}>
                            <Download className="h-4 w-4 mr-2" /> Export CSV
                        </Button>
                        <Button variant="outline" className="rounded-xl" onClick={handleExportOverviewPDF}>
                            <Download className="h-4 w-4 mr-2" /> Export PDF
                        </Button>
                        <Button variant="secondary" className="rounded-xl shadow-sm border border-border" onClick={() => setBroadcastOpen(true)}>
                            Send Announcement
                        </Button>
                        <Button className="rounded-xl shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-shadow" onClick={() => setAddOrgOpen(true)}>
                            <Plus className="h-4 w-4 mr-2" /> New Organization
                        </Button>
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
                                                <BarChart data={CHART_DATA} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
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
                                        <Button variant="outline" className="rounded-xl" onClick={handleExportOrgs}>
                                            <Download className="h-4 w-4 mr-2" /> Export CSV
                                        </Button>
                                        <Button variant="outline" className="rounded-xl" onClick={handleExportOrgsPDF}>
                                            <Download className="h-4 w-4 mr-2" /> Export PDF
                                        </Button>
                                        <div className="relative flex-1 sm:max-w-[200px]">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                            <Input
                                                placeholder="Search organizations..."
                                                className="pl-9 rounded-xl bg-background border-transparent shadow-inner w-full h-9 text-sm"
                                                value={searchQuery}
                                                onChange={(e) => setSearchQuery(e.target.value)}
                                            />
                                        </div>
                                        <Select value={selectedPlan} onValueChange={setSelectedPlan}>
                                            <SelectTrigger className="w-[130px] rounded-xl bg-background border-transparent shadow-inner h-9 text-sm"><SelectValue placeholder="All Plans" /></SelectTrigger>
                                            <SelectContent className="rounded-xl">
                                                <SelectItem value="all" className="rounded-lg">All Plans</SelectItem>
                                                {Object.entries(PLAN_LABELS).map(([k, v]) => (
                                                    <SelectItem key={k} value={k} className="rounded-lg">{v}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <Select value={orgStatusFilter} onValueChange={setOrgStatusFilter}>
                                            <SelectTrigger className="w-[130px] rounded-xl bg-background border-transparent shadow-inner h-9 text-sm"><SelectValue placeholder="Status" /></SelectTrigger>
                                            <SelectContent className="rounded-xl">
                                                <SelectItem value="all" className="rounded-lg">All Statuses</SelectItem>
                                                <SelectItem value="pending" className="rounded-lg">Pending</SelectItem>
                                                <SelectItem value="active" className="rounded-lg">Active</SelectItem>
                                                <SelectItem value="blocked" className="rounded-lg">Blocked</SelectItem>
                                            </SelectContent>
                                        </Select>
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
                                        <Button variant="outline" className="rounded-xl" onClick={handleExportSubs}>
                                            <Download className="h-4 w-4 mr-2" /> Export CSV
                                        </Button>
                                        <Button variant="outline" className="rounded-xl" onClick={handleExportSubsPDF}>
                                            <Download className="h-4 w-4 mr-2" /> Export PDF
                                        </Button>
                                        <div className="relative flex-1 sm:max-w-[200px]">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                            <Input
                                                placeholder="Search school..."
                                                className="pl-9 rounded-xl bg-background border-transparent shadow-inner w-full h-9 text-sm"
                                                value={subSearchQuery}
                                                onChange={(e) => setSubSearchQuery(e.target.value)}
                                            />
                                        </div>
                                        <Select value={subStatusFilter} onValueChange={setSubStatusFilter}>
                                            <SelectTrigger className="w-[130px] rounded-xl bg-background border-transparent shadow-inner h-9 text-sm"><SelectValue placeholder="Status" /></SelectTrigger>
                                            <SelectContent className="rounded-xl">
                                                <SelectItem value="all" className="rounded-lg">All Statuses</SelectItem>
                                                <SelectItem value="active" className="rounded-lg">Active</SelectItem>
                                                <SelectItem value="expired" className="rounded-lg">Expired</SelectItem>
                                                <SelectItem value="suspended" className="rounded-lg">Suspended</SelectItem>
                                                <SelectItem value="cancelled" className="rounded-lg">Cancelled</SelectItem>
                                            </SelectContent>
                                        </Select>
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
                                                                        <DropdownMenuItem className="rounded-lg cursor-pointer font-medium" onClick={() => handleSuspendSubscription(sub._id)}>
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
                                        <Button variant="outline" className="rounded-xl" onClick={handleExportPayments}>
                                            <Download className="h-4 w-4 mr-2" /> Export CSV
                                        </Button>
                                        <Button variant="outline" className="rounded-xl" onClick={handleExportPaymentsPDF}>
                                            <Download className="h-4 w-4 mr-2" /> Export PDF
                                        </Button>
                                        <div className="relative flex-1 sm:max-w-[200px]">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                            <Input
                                                placeholder="Search payments..."
                                                className="pl-9 rounded-xl bg-background border-transparent shadow-inner w-full h-9 text-sm"
                                                value={paySearchQuery}
                                                onChange={(e) => setPaySearchQuery(e.target.value)}
                                            />
                                        </div>
                                        <Select value={payStatusFilter} onValueChange={setPayStatusFilter}>
                                            <SelectTrigger className="w-[130px] rounded-xl bg-background border-transparent shadow-inner h-9 text-sm"><SelectValue placeholder="Status" /></SelectTrigger>
                                            <SelectContent className="rounded-xl">
                                                <SelectItem value="all" className="rounded-lg">All Statuses</SelectItem>
                                                <SelectItem value="completed" className="rounded-lg">Completed</SelectItem>
                                                <SelectItem value="pending" className="rounded-lg">Pending</SelectItem>
                                                <SelectItem value="failed" className="rounded-lg">Failed</SelectItem>
                                                <SelectItem value="refunded" className="rounded-lg">Refunded</SelectItem>
                                            </SelectContent>
                                        </Select>
                                            <Select value={payMethodFilter} onValueChange={setPayMethodFilter}>
                                                <SelectTrigger className="w-[140px] rounded-xl bg-background border-transparent shadow-inner h-9 text-sm"><SelectValue placeholder="Method" /></SelectTrigger>
                                                <SelectContent className="rounded-xl">
                                                    <SelectItem value="all" className="rounded-lg">All Methods</SelectItem>
                                                    <SelectItem value="bank_transfer" className="rounded-lg">Bank Transfer</SelectItem>
                                                    <SelectItem value="credit_card" className="rounded-lg">Credit Card</SelectItem>
                                                    <SelectItem value="cash" className="rounded-lg">Cash</SelectItem>
                                                    <SelectItem value="digital_wallet" className="rounded-lg">Digital Wallet</SelectItem>
                                                </SelectContent>
                                            </Select>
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
                                    <Button
                                        variant="outline"
                                        className="rounded-xl gap-2"
                                        onClick={() => fetchPlans()}
                                    >
                                        <RefreshCw className="h-4 w-4" /> Refresh Plans
                                    </Button>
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
                                                        {conversations
                                                            .filter((c: any) => {
                                                                const name = `${c.partner?.personal_info?.first_name || ''} ${c.partner?.personal_info?.last_name || ''} ${c.partner?.username || ''}`.toLowerCase()
                                                                return name.includes(contactSearch.toLowerCase())
                                                            })
                                                            .map((conv: any) => {
                                                                const p = conv.partner
                                                                const fullName = `${p?.personal_info?.first_name || ''} ${p?.personal_info?.last_name || ''}`.trim() || p?.username
                                                                const isSelected = selectedContact?._id === p?._id
                                                                return (
                                                                    <button
                                                                        key={p?._id}
                                                                        onClick={() => openChat(p)}
                                                                        className={cn(
                                                                            "w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors text-left",
                                                                            isSelected && "bg-primary/10 border-r-2 border-primary"
                                                                        )}
                                                                    >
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
                                                                                {conv.lastMessage?.content || '—'}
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
                                                    {contacts
                                                        .filter((c: any) => {
                                                            const name = `${c.personal_info?.first_name || ''} ${c.personal_info?.last_name || ''} ${c.username || ''} ${c.org_id?.name || ''}`.toLowerCase()
                                                            return name.includes(contactSearch.toLowerCase())
                                                        })
                                                        .map((contact: any) => {
                                                            const fullName = `${contact.personal_info?.first_name || ''} ${contact.personal_info?.last_name || ''}`.trim() || contact.username
                                                            const isSelected = selectedContact?._id === contact._id
                                                            return (
                                                                <button
                                                                    key={contact._id}
                                                                    onClick={() => openChat(contact)}
                                                                    className={cn(
                                                                        "w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors text-left",
                                                                        isSelected && "bg-primary/10 border-r-2 border-primary"
                                                                    )}
                                                                >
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
            <EditPlanDialog
                open={!!editPlanTarget}
                onOpenChange={(v) => !v && setEditPlanTarget(null)}
                plan={editPlanTarget}
                onSaved={(updatedPlan) => {
                    setPlans(prev => prev.map(p => p._id === updatedPlan._id ? updatedPlan : p))
                    setEditPlanTarget(null)
                }}
            />
            <CancelConfirmDialog
                open={!!cancelTarget}
                onOpenChange={(v) => !v && setCancelTarget(null)}
                onConfirm={() => {
                    if (cancelTarget) handleCancelSubscription(cancelTarget)
                    setCancelTarget(null)
                }}
            />
        </div>
    )
}

function EditPlanDialog({ open, onOpenChange, plan, onSaved }) {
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
        } catch (err) {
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

function CancelConfirmDialog({ open, onOpenChange, onConfirm }: { open: boolean; onOpenChange: (v: boolean) => void; onConfirm: () => void }) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:rounded-3xl border-0 shadow-2xl sm:max-w-[400px]">
                <DialogHeader>
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-red-500/10 text-red-500 rounded-xl">
                            <XCircle className="h-5 w-5" />
                        </div>
                        <DialogTitle className="text-xl">Cancel Subscription</DialogTitle>
                    </div>
                    <DialogDescription className="pt-1">
                        Are you sure you want to cancel this subscription? This action cannot be undone.
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter className="flex gap-3 pt-4">
                    <Button variant="outline" className="rounded-xl flex-1" onClick={() => onOpenChange(false)}>
                        Keep Active
                    </Button>
                    <Button className="rounded-xl flex-1 bg-red-600 hover:bg-red-700 text-white" onClick={onConfirm}>
                        Yes, Cancel
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
