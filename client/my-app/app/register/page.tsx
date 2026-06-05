"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import api from "@/lib/axios"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { CheckCircle2, School, Users, Building2, ArrowRight, Sparkles, Shield, Clock } from "lucide-react"
import { cn } from "@/lib/utils"

const STEPS = ["Organization", "Admin Account", "Review"]

export default function RegisterOrganizationPage() {
    const router = useRouter()
    const [step, setStep] = useState(0)
    const [loading, setLoading] = useState(false)
    const [success, setSuccess] = useState(false)
    const [error, setError] = useState("")
    const [form, setForm] = useState({
        name: "", slug: "", type: "center",
        admin_first_name: "", admin_last_name: "",
        admin_username: "", admin_email: "", admin_password: "", admin_password_confirm: ""
    })

    const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

    const generateSlug = (name: string) =>
        name.toLowerCase().trim().replace(/\s+/g, '-').replace(/[^\w-]+/g, '').replace(/--+/g, '-')

    const handleNameChange = (v: string) => {
        setForm(f => ({ ...f, name: v, slug: generateSlug(v) }))
    }

    const validateStep = () => {
        if (step === 0) {
            if (!form.name.trim()) return "Organization name is required"
            if (!form.slug.trim()) return "Slug is required"
        }
        if (step === 1) {
            if (!form.admin_username.trim()) return "Username is required"
            if (!form.admin_email.trim()) return "Email is required"
            if (form.admin_password.length < 6) return "Password must be at least 6 characters"
            if (form.admin_password !== form.admin_password_confirm) return "Passwords do not match"
        }
        return ""
    }

    const nextStep = () => {
        const err = validateStep()
        if (err) { setError(err); return }
        setError("")
        setStep(s => s + 1)
    }

    const handleSubmit = async () => {
        setLoading(true)
        setError("")
        try {
            await api.post("/organizations/register", {
                name: form.name,
                slug: form.slug,
                type: form.type,
                admin_first_name: form.admin_first_name,
                admin_last_name: form.admin_last_name,
                admin_username: form.admin_username,
                admin_email: form.admin_email,
                admin_password: form.admin_password,
            })
            setSuccess(true)
        } catch (e: any) {
            setError(e?.response?.data?.message || "Registration failed. Please try again.")
        } finally {
            setLoading(false)
        }
    }

    if (success) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 flex items-center justify-center p-4">
                <div className="w-full max-w-md text-center space-y-6 animate-in fade-in zoom-in duration-500">
                    <div className="mx-auto w-24 h-24 rounded-full bg-emerald-500/20 border-2 border-emerald-500/40 flex items-center justify-center">
                        <CheckCircle2 className="h-12 w-12 text-emerald-400" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-black text-white mb-3">Request Submitted!</h1>
                        <p className="text-slate-400 leading-relaxed">
                            Your organization registration is under review. The platform owner will approve your request shortly. 
                            Once approved, you'll receive a <span className="text-emerald-400 font-bold">30-day free trial</span> automatically.
                        </p>
                    </div>
                    <div className="p-5 rounded-2xl bg-white/5 border border-white/10 text-left space-y-3">
                        <p className="text-sm text-slate-400 flex items-center gap-2">
                            <Clock className="h-4 w-4 text-violet-400" />
                            Typical review time: <strong className="text-white">24–48 hours</strong>
                        </p>
                        <p className="text-sm text-slate-400 flex items-center gap-2">
                            <Sparkles className="h-4 w-4 text-amber-400" />
                            30-day free trial activated on approval
                        </p>
                        <p className="text-sm text-slate-400 flex items-center gap-2">
                            <Shield className="h-4 w-4 text-blue-400" />
                            No credit card required
                        </p>
                    </div>
                    <Button className="w-full rounded-2xl py-6 text-base font-bold bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 border-0 shadow-lg shadow-violet-500/30" onClick={() => router.push('/login')}>
                        Go to Login
                    </Button>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 flex items-center justify-center p-4">
            {/* Background blobs */}
            <div className="absolute top-0 left-0 w-96 h-96 bg-violet-600/20 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
            <div className="absolute bottom-0 right-0 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl translate-x-1/2 translate-y-1/2 pointer-events-none" />

            <div className="relative w-full max-w-lg">
                {/* Header */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 shadow-lg shadow-violet-500/30 mb-4">
                        <School className="h-8 w-8 text-white" />
                    </div>
                    <h1 className="text-3xl font-black text-white">Register Your Organization</h1>
                    <p className="text-slate-400 mt-2">Get started with a free 30-day trial after approval</p>
                </div>

                {/* Step Indicator */}
                <div className="flex items-center justify-center gap-2 mb-8">
                    {STEPS.map((s, i) => (
                        <div key={i} className="flex items-center gap-2">
                            <div className={cn(
                                "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300",
                                i < step ? "bg-emerald-500 text-white" :
                                i === step ? "bg-violet-600 text-white ring-4 ring-violet-500/30" :
                                "bg-white/10 text-slate-500"
                            )}>
                                {i < step ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
                            </div>
                            <span className={cn("text-xs font-semibold hidden sm:block", i === step ? "text-white" : "text-slate-500")}>{s}</span>
                            {i < STEPS.length - 1 && <div className={cn("w-8 h-px", i < step ? "bg-emerald-500" : "bg-white/10")} />}
                        </div>
                    ))}
                </div>

                {/* Card */}
                <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl">
                    {error && (
                        <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm font-medium">
                            {error}
                        </div>
                    )}

                    {/* Step 0: Organization Details */}
                    {step === 0 && (
                        <div className="space-y-5 animate-in fade-in duration-300">
                            <div className="flex items-center gap-2 mb-2">
                                <Building2 className="h-5 w-5 text-violet-400" />
                                <h2 className="text-lg font-bold text-white">Organization Details</h2>
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Organization Name *</label>
                                <Input
                                    className="rounded-xl bg-white/5 border-white/10 text-white placeholder:text-slate-500 focus-visible:ring-violet-500 h-12"
                                    placeholder="e.g. International Academy"
                                    value={form.name}
                                    onChange={e => handleNameChange(e.target.value)}
                                />
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">URL Slug *</label>
                                <div className="flex items-center rounded-xl bg-white/5 border border-white/10 overflow-hidden">
                                    <span className="px-3 py-3 text-slate-500 text-sm border-r border-white/10">platform.io/</span>
                                    <Input
                                        className="rounded-none border-0 bg-transparent text-white placeholder:text-slate-500 focus-visible:ring-0 h-12"
                                        placeholder="my-school"
                                        value={form.slug}
                                        onChange={e => set('slug', e.target.value)}
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Organization Type</label>
                                <Select value={form.type} onValueChange={v => set('type', v)}>
                                    <SelectTrigger className="rounded-xl bg-white/5 border-white/10 text-white h-12">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent className="rounded-xl">
                                        <SelectItem value="center">Training Center</SelectItem>
                                        <SelectItem value="organization">School / Organization</SelectItem>
                                        <SelectItem value="teacher">Individual Teacher</SelectItem>
                                        <SelectItem value="other">Other</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    )}

                    {/* Step 1: Admin Account */}
                    {step === 1 && (
                        <div className="space-y-5 animate-in fade-in duration-300">
                            <div className="flex items-center gap-2 mb-2">
                                <Users className="h-5 w-5 text-violet-400" />
                                <h2 className="text-lg font-bold text-white">Admin Account</h2>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">First Name</label>
                                    <Input className="rounded-xl bg-white/5 border-white/10 text-white placeholder:text-slate-500 focus-visible:ring-violet-500 h-12" placeholder="John" value={form.admin_first_name} onChange={e => set('admin_first_name', e.target.value)} />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Last Name</label>
                                    <Input className="rounded-xl bg-white/5 border-white/10 text-white placeholder:text-slate-500 focus-visible:ring-violet-500 h-12" placeholder="Doe" value={form.admin_last_name} onChange={e => set('admin_last_name', e.target.value)} />
                                </div>
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Username *</label>
                                <Input className="rounded-xl bg-white/5 border-white/10 text-white placeholder:text-slate-500 focus-visible:ring-violet-500 h-12" placeholder="admin_user" value={form.admin_username} onChange={e => set('admin_username', e.target.value)} />
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Email Address *</label>
                                <Input type="email" className="rounded-xl bg-white/5 border-white/10 text-white placeholder:text-slate-500 focus-visible:ring-violet-500 h-12" placeholder="admin@school.com" value={form.admin_email} onChange={e => set('admin_email', e.target.value)} />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Password * (min 6)</label>
                                    <Input type="password" className="rounded-xl bg-white/5 border-white/10 text-white placeholder:text-slate-500 focus-visible:ring-violet-500 h-12" placeholder="••••••••" value={form.admin_password} onChange={e => set('admin_password', e.target.value)} />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">Confirm Password</label>
                                    <Input type="password" className={cn("rounded-xl bg-white/5 border-white/10 text-white placeholder:text-slate-500 focus-visible:ring-violet-500 h-12", form.admin_password_confirm && form.admin_password !== form.admin_password_confirm ? "border-red-500" : "")} placeholder="••••••••" value={form.admin_password_confirm} onChange={e => set('admin_password_confirm', e.target.value)} />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Step 2: Review */}
                    {step === 2 && (
                        <div className="space-y-4 animate-in fade-in duration-300">
                            <div className="flex items-center gap-2 mb-2">
                                <CheckCircle2 className="h-5 w-5 text-violet-400" />
                                <h2 className="text-lg font-bold text-white">Review & Submit</h2>
                            </div>
                            <div className="space-y-3 p-5 rounded-2xl bg-white/5 border border-white/10">
                                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Organization</p>
                                <Row label="Name" value={form.name} />
                                <Row label="Slug" value={`/${form.slug}`} />
                                <Row label="Type" value={form.type} />
                            </div>
                            <div className="space-y-3 p-5 rounded-2xl bg-white/5 border border-white/10">
                                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Admin Account</p>
                                <Row label="Name" value={`${form.admin_first_name} ${form.admin_last_name}`.trim() || '-'} />
                                <Row label="Username" value={form.admin_username} />
                                <Row label="Email" value={form.admin_email} />
                            </div>
                            <div className="p-4 rounded-2xl bg-violet-500/10 border border-violet-500/20 text-sm text-violet-300 flex items-start gap-3">
                                <Sparkles className="h-4 w-4 mt-0.5 shrink-0" />
                                <span>After the owner approves your request, your account will be activated with a <strong>30-day free trial</strong> — no payment needed.</span>
                            </div>
                        </div>
                    )}

                    {/* Navigation */}
                    <div className="flex gap-3 mt-8">
                        {step > 0 && (
                            <Button variant="outline" className="flex-1 rounded-2xl h-12 border-white/10 text-white hover:bg-white/10 bg-transparent" onClick={() => { setStep(s => s - 1); setError("") }}>
                                Back
                            </Button>
                        )}
                        {step < 2 ? (
                            <Button className="flex-1 rounded-2xl h-12 font-bold bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 border-0 shadow-lg shadow-violet-500/30" onClick={nextStep}>
                                Continue <ArrowRight className="ml-2 h-4 w-4" />
                            </Button>
                        ) : (
                            <Button className="flex-1 rounded-2xl h-12 font-bold bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 border-0 shadow-lg shadow-emerald-500/30" onClick={handleSubmit} disabled={loading}>
                                {loading ? "Submitting..." : "Submit Registration"}
                            </Button>
                        )}
                    </div>

                    <p className="text-center text-sm text-slate-500 mt-4">
                        Already have an account?{" "}
                        <button className="text-violet-400 hover:text-violet-300 font-semibold underline-offset-2 hover:underline" onClick={() => router.push('/login')}>
                            Sign in
                        </button>
                    </p>
                </div>
            </div>
        </div>
    )
}

function Row({ label, value }: { label: string, value: string }) {
    return (
        <div className="flex items-center justify-between py-1 border-b border-white/5 last:border-0">
            <span className="text-sm text-slate-500">{label}</span>
            <span className="text-sm font-semibold text-white">{value}</span>
        </div>
    )
}
