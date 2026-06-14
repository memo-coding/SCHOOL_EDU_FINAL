"use client"

import React, { useState, useEffect, useCallback } from "react"
import { useLanguage } from "@/context/LanguageContext"
import { useParams } from "next/navigation"
import Link from "next/link"
import { useAppSelector } from "@/store/hooks"
import api from "@/lib/axios"
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
    CardFooter
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import {
    CreditCard, LayoutGrid, List, Receipt, AlertCircle,
    ArrowRight, Wallet, Landmark, History, Banknote, Check, Smartphone, Building2
} from "lucide-react"
import { toast } from "sonner"
import { format } from "date-fns"
import { PaymentMethodSelector, PaymentType } from "@/components/dashboard/fees/PaymentMethodSelector"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

import Image from "next/image"

interface Fee {
    _id: string
    fee_type: string
    description: string
    amount: number
    paid_amount: number
    due_date: string
    status: 'paid' | 'pending' | 'overdue' | 'partial' | 'cancelled' | 'pending_approval'
    academic_year: string
}

function FeeCard({ fee, onPay, getStatusBadge, t, dir }: { fee: Fee, onPay: () => void, getStatusBadge: (status: string) => React.ReactNode, t: (key: string) => string, dir: string }) {
    const currency = dir === 'rtl' ? 'ج.م' : '£'
    return (
        <Card key={fee._id} className="overflow-hidden group hover:border-primary/40 transition-all hover:shadow-xl hover:shadow-primary/5 border-2">
            <div className="p-1 bg-muted/30">
                <div className="flex items-center justify-between p-3">
                    <Badge variant="secondary" className="bg-white/50">{fee.academic_year}</Badge>
                    {getStatusBadge(fee.status)}
                </div>
            </div>
            <CardHeader>
                <CardTitle className="text-xl capitalize">{fee.fee_type}</CardTitle>
                <CardDescription className="line-clamp-2">{fee.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex justify-between items-end">
                    <div className="space-y-1">
                        <p className="text-sm text-muted-foreground">{t("amount")}</p>
                        <p className="text-2xl font-bold">{currency}{fee.amount.toLocaleString()}</p>
                    </div>
                    <div className="text-right space-y-1">
                        <p className="text-sm text-muted-foreground">{t("dueDate") || "Due Date"}</p>
                        <p className="text-sm font-semibold">{format(new Date(fee.due_date), 'PPP')}</p>
                    </div>
                </div>

                {fee.paid_amount > 0 && (
                    <div className="space-y-2">
                        <div className="flex justify-between text-xs font-medium">
                            <span className="text-green-600">{t("paid")}: {currency}{fee.paid_amount}</span>
                            <span className="text-muted-foreground">{t("remainingBalance")}: {currency}{fee.amount - fee.paid_amount}</span>
                        </div>
                        <div className="h-2 bg-secondary rounded-full overflow-hidden">
                            <div
                                className="h-full bg-green-500 transition-all"
                                style={{ width: `${(fee.paid_amount / fee.amount) * 100}%` }}
                            />
                        </div>
                    </div>
                )}
            </CardContent>
            <CardFooter className="pt-0 border-t bg-muted/5 mt-auto">
                {fee.status === 'pending_approval' ? (
                    <Button
                        className="w-full mt-4 gap-2 bg-yellow-500 hover:bg-yellow-500 text-white cursor-default"
                        disabled
                    >
                        <History className="w-4 h-4" />
                        {t("pendingApproval") || "Pending Approval"}
                    </Button>
                ) : fee.status !== 'paid' && fee.status !== 'cancelled' ? (
                    <Button
                        className="w-full mt-4 gap-2"
                        onClick={onPay}
                    >
                        <CreditCard className="w-4 h-4" />
                        {t("payNow")}
                    </Button>
                ) : (
                    <Button variant="outline" className="w-full mt-4" disabled>
                        {fee.status === 'paid' ? t("completedPayment") : t("cancelledStatus")}
                    </Button>
                )}
            </CardFooter>
        </Card>
    )
}

export default function FeesPage() {
    const { t, dir } = useLanguage()
    const { slug } = useParams()
    const { user, student } = useAppSelector((state) => state.auth)
    const [fees, setFees] = useState<Fee[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [selectedFee, setSelectedFee] = useState<Fee | null>(null)
    const [paymentMethod, setPaymentMethod] = useState<PaymentType | null>(null)
    const [isProcessing, setIsProcessing] = useState(false)
    const [schoolPaymentInfo, setSchoolPaymentInfo] = useState({
        vodafone_cash: "010 1234 5678",
        vodafone_cash_name: "",
        instapay: "school@instapay",
        instapay_name: "",
        bank_name: "",
        bank_account_number: "",
        bank_account_holder: "",
        bank_notes: ""
    })

    const currency = dir === 'rtl' ? 'ج.م' : '£'

    const fetchFees = useCallback(async () => {
        try {
            setIsLoading(true)
            const res = await api.get('/fees/my-fees')
            if (res.data.success) {
                setFees(res.data.data)
            }
        } catch (error: any) {
            console.error("Failed to fetch fees", error)
            const studentId = student?._id
            if (error.response?.status === 404 && studentId) {
                const res = await api.get(`/fees/student/${studentId}`)
                if (res.data.success) setFees(res.data.data.fees)
            }
        } finally {
            setIsLoading(false)
        }
    }, [user, student])

    useEffect(() => {
        fetchFees()
        fetchSchoolPaymentInfo()
    }, [fetchFees])

    const fetchSchoolPaymentInfo = async () => {
        try {
            const [vCashRes, vCashNameRes, instaRes, instaNameRes, bankNameRes, bankAccountRes, bankHolderRes, bankNotesRes] = await Promise.all([
                api.get("/dashboard/settings/manual_payment_vodafone_cash"),
                api.get("/dashboard/settings/manual_payment_vodafone_cash_name"),
                api.get("/dashboard/settings/manual_payment_instapay"),
                api.get("/dashboard/settings/manual_payment_instapay_name"),
                api.get("/dashboard/settings/manual_payment_bank_name"),
                api.get("/dashboard/settings/manual_payment_bank_account_number"),
                api.get("/dashboard/settings/manual_payment_bank_account_holder"),
                api.get("/dashboard/settings/manual_payment_bank_notes")
            ])

            setSchoolPaymentInfo({
                vodafone_cash: vCashRes.data.data?.value || "010 1234 5678",
                vodafone_cash_name: vCashNameRes.data.data?.value || "",
                instapay: instaRes.data.data?.value || "school@instapay",
                instapay_name: instaNameRes.data.data?.value || "",
                bank_name: bankNameRes.data.data?.value || "",
                bank_account_number: bankAccountRes.data.data?.value || "",
                bank_account_holder: bankHolderRes.data.data?.value || "",
                bank_notes: bankNotesRes.data.data?.value || ""
            })
        } catch (error) {
            console.error("Failed to fetch school payment info", error)
        }
    }

    const [isManualModalOpen, setIsManualModalOpen] = useState(false)
    const [manualFee, setManualFee] = useState<Fee | null>(null)
    const [manualMethod, setManualMethod] = useState<'vodafone_cash' | 'instapay' | 'bank_transfer'>('vodafone_cash')
    const [senderPhone, setSenderPhone] = useState("")
    const [senderName, setSenderName] = useState("")
    const [screenshotFile, setScreenshotFile] = useState<File | null>(null)
    const [validationErrors, setValidationErrors] = useState<Record<string, string>>({})

    const handleManualSubmit = async () => {
        if (!manualFee) return

        const newErrors: Record<string, string> = {}
        if (!senderPhone.trim()) {
            newErrors.senderPhone = dir === 'rtl' 
                ? (manualMethod === 'instapay' ? "يوزر انستا باي مطلوب" : manualMethod === 'bank_transfer' ? "رقم الحساب مطلوب" : "رقم الهاتف مطلوب")
                : (manualMethod === 'instapay' ? "InstaPay username is required" : manualMethod === 'bank_transfer' ? "Account number is required" : "Sender phone number is required")
        } else if (manualMethod === 'vodafone_cash' && !/^[0-9+]{10,15}$/.test(senderPhone.trim())) {
            newErrors.senderPhone = dir === 'rtl' ? "رقم هاتف غير صحيح" : "Invalid phone number format"
        }

        if (!senderName.trim()) {
            newErrors.senderName = dir === 'rtl' ? "اسم صاحب الحساب مطلوب" : "Account registered name is required"
        }

        if (!screenshotFile) {
            newErrors.screenshot = dir === 'rtl' ? "صورة التحويل مطلوبة" : "Screenshot of transfer is required"
        }

        if (Object.keys(newErrors).length > 0) {
            setValidationErrors(newErrors)
            toast.error(dir === 'rtl' ? "يرجى ملء جميع الحقول المطلوبة بشكل صحيح" : "Please fill all required fields correctly")
            return
        }

        setValidationErrors({})

        try {
            setIsProcessing(true)
            const formData = new FormData()
            formData.append('sender_phone', senderPhone.trim())
            formData.append('sender_name', senderName.trim())
            formData.append('payment_method', manualMethod === 'instapay' ? 'manual_transfer' : manualMethod === 'bank_transfer' ? 'bank_transfer' : 'vodafone_cash')
            if (screenshotFile) {
                formData.append('screenshot', screenshotFile)
            }

            const res = await api.post(`/fees/${manualFee._id}/request-approval`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            })

            if (res.data.success) {
                toast.success(dir === 'rtl' 
                    ? "تم إرسال طلب التحقق بنجاح! في انتظار موافقة الإدارة." 
                    : "Transfer verification request submitted! Pending admin approval.")
                setIsManualModalOpen(false)
                setManualFee(null)
                setSenderPhone("")
                setSenderName("")
                setManualMethod('vodafone_cash')
                setScreenshotFile(null)
                fetchFees()
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || (dir === 'rtl' ? "فشل إرسال طلب التحقق" : "Failed to submit verification request"))
        } finally {
            setIsProcessing(false)
        }
    }

    const handlePayment = async () => {
        if (!selectedFee || !paymentMethod) return

        if (paymentMethod === 'manual_transfer' || paymentMethod === 'vodafone_cash') {
            setManualFee(selectedFee)
            setSelectedFee(null)
            setIsManualModalOpen(true)
            return
        }

        try {
            setIsProcessing(true)
            const res = await api.post('/payments/paymob/intent', {
                feeId: selectedFee._id,
                method: paymentMethod
            })

            if (res.data.success) {
                toast.success(t("redirectingToPayment"))
                window.location.href = res.data.data.paymentUrl
            }
        } catch (error) {
            toast.error(t("failedToInitiatePayment"))
        } finally {
            setIsProcessing(false)
        }
    }

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'paid': return <Badge className="bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20 dark:border-green-800/40">{t("paid")}</Badge>
            case 'pending': return <Badge className="bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/20 dark:border-yellow-800/40">{t("pendingFees").split(' ')[0]}</Badge>
            case 'pending_approval': return <Badge className="bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20 dark:border-orange-800/40">{t("pendingApproval") || "Pending Approval"}</Badge>
            case 'overdue': return <Badge className="bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20 dark:border-red-800/40 font-bold uppercase text-[10px]">{t("overdueFees").split(' ')[0]}</Badge>
            case 'partial': return <Badge className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20 dark:border-blue-800/40">{t("partialFees").split(' ')[0]}</Badge>
            default: return <Badge variant="outline">{status}</Badge>
        }
    }

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] gap-4">
                <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                <p className="text-muted-foreground font-medium">{t("loadingFinancialRecords")}</p>
            </div>
        )
    }

    const pendingFees = fees.filter(f => f.status !== 'paid' && f.status !== 'cancelled')
    const totalDue = pendingFees.reduce((acc, curr) => acc + (curr.amount - curr.paid_amount), 0)
    const isAdmin = user?.role === 'super_admin' || user?.role === 'admin'

    return (
        <div className="p-8 max-w-7xl mx-auto space-y-8" dir={dir}>
            {/* Admin Banner */}
            {isAdmin && (
                <div className="flex items-center justify-between bg-primary/5 border border-primary/20 rounded-xl p-4">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-primary/10 rounded-lg">
                            <Banknote className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                            <p className="font-semibold text-sm">{t("adminFeeManagement")}</p>
                            <p className="text-xs text-muted-foreground">{t("adminFeeManagementDesc")}</p>
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <Link href={`/${slug}/dashboard/fees/payments`}>
                            <Button variant="outline" size="sm" className="gap-2">
                                <Receipt className="w-4 h-4" />
                                {dir === 'rtl' ? 'سجل المدفوعات' : 'Payment Ledger'}
                            </Button>
                        </Link>
                        <Link href={`/${slug}/dashboard/fees/manage`}>
                            <Button size="sm" className="gap-2">
                                <Receipt className="w-4 h-4" />
                                {t("manageFees")}
                            </Button>
                        </Link>
                    </div>
                </div>
            )}

            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-4xl font-bold tracking-tight">{t("tuitionAndFees")}</h1>
                    <p className="text-muted-foreground text-lg">{t("manageSchoolPayments")}</p>
                </div>
                <div className="bg-primary/5 border border-primary/10 p-4 rounded-2xl flex items-center gap-6 shadow-sm">
                    <div className="space-y-0.5">
                        <p className="text-sm font-medium text-muted-foreground">{t("totalBalanceDue")}</p>
                        <p className="text-3xl font-bold text-primary">{currency}{totalDue.toLocaleString()}</p>
                    </div>
                    <div className="h-10 w-px bg-primary/20" />
                    <Button
                        size="lg"
                        className="rounded-xl shadow-lg shadow-primary/20"
                        disabled={totalDue <= 0}
                        onClick={() => setSelectedFee(pendingFees[0])}
                    >
                        {t("payOutstanding")}
                        <ArrowRight className="w-4 h-4 ms-2" />
                    </Button>
                </div>
            </div>

            <Tabs defaultValue="all" className="w-full">
                <TabsList className="bg-secondary/30 p-1 rounded-xl mb-6">
                    <TabsTrigger value="all" className="rounded-lg">{t("allRecords")}</TabsTrigger>
                    <TabsTrigger value="pending" className="rounded-lg">{t("pendingPayments")}</TabsTrigger>
                    <TabsTrigger value="history" className="rounded-lg">{t("paymentHistory")}</TabsTrigger>
                </TabsList>

                <TabsContent value="all" className="space-y-6">
                    {fees.length === 0 ? (
                        <Card className="border-dashed py-20 text-center">
                            <CardContent>
                                <Receipt className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                                <h3 className="text-xl font-semibold">{t("noRecordsFound")}</h3>
                                <p className="text-muted-foreground">{t("noFeesAssigned")}</p>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {fees.map((fee) => (
                                <FeeCard key={fee._id} fee={fee} onPay={() => setSelectedFee(fee)} getStatusBadge={getStatusBadge} t={t} dir={dir} />
                            ))}
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="pending" className="space-y-6">
                    {pendingFees.length === 0 ? (
                        <Card className="border-dashed py-20 text-center">
                            <CardContent>
                                <Receipt className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                                <h3 className="text-xl font-semibold">{t("noRecordsFound")}</h3>
                                <p className="text-muted-foreground">{t("noFeesAssigned")}</p>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {pendingFees.map((fee) => (
                                <FeeCard key={fee._id} fee={fee} onPay={() => setSelectedFee(fee)} getStatusBadge={getStatusBadge} t={t} dir={dir} />
                            ))}
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="history" className="space-y-6">
                    {fees.filter(f => f.status === 'paid').length === 0 ? (
                        <Card className="border-dashed py-20 text-center">
                            <CardContent>
                                <Receipt className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                                <h3 className="text-xl font-semibold">{t("noRecordsFound")}</h3>
                                <p className="text-muted-foreground">{t("noFeesAssigned")}</p>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {fees.filter(f => f.status === 'paid').map((fee) => (
                                <FeeCard key={fee._id} fee={fee} onPay={() => setSelectedFee(fee)} getStatusBadge={getStatusBadge} t={t} dir={dir} />
                            ))}
                        </div>
                    )}
                </TabsContent>
            </Tabs>

            {/* Payment Dialog */}
            <Dialog open={!!selectedFee} onOpenChange={(open) => !open && setSelectedFee(null)}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>{t("continueToPay")}</DialogTitle>
                        <DialogDescription>
                            {t("recordingPaymentFor")} <span className="font-semibold text-foreground uppercase">{selectedFee?.fee_type}</span>
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-6">
                        <div className="bg-muted/50 p-4 rounded-xl flex items-center justify-between">
                            <span className="text-sm font-medium text-muted-foreground">{t("totalBalanceDue")}:</span>
                            <span className="text-2xl font-bold text-primary">
                                {currency}{(selectedFee ? selectedFee.amount - selectedFee.paid_amount : 0).toLocaleString()}
                            </span>
                        </div>

                        <PaymentMethodSelector
                            selected={paymentMethod}
                            onSelect={setPaymentMethod}
                        />
                    </div>

                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button variant="ghost" onClick={() => setSelectedFee(null)}>{t("cancel")}</Button>
                        <Button
                            className="bg-primary hover:bg-primary/90 px-8"
                            disabled={!paymentMethod || isProcessing}
                            onClick={handlePayment}
                        >
                            {isProcessing ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    {t("processingPayment")}
                                </>
                            ) : t("continueToPay")}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={isManualModalOpen} onOpenChange={(open) => {
                setIsManualModalOpen(open);
                if (!open) {
                    setManualFee(null);
                    setSenderPhone("");
                    setSenderName("");
                    setScreenshotFile(null);
                    setValidationErrors({});
                    setManualMethod('vodafone_cash');
                }
            }}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>{dir === 'rtl' ? "التحقق من التحويل اليدوي" : "Manual Transfer Verification"}</DialogTitle>
                        <DialogDescription>
                            {dir === 'rtl' 
                                ? "حول المبلغ إلى أحد الحسابات التالية ثم ارفع صورة التحويل وأدخل بياناتك للموافقة."
                                : "Transfer the amount to one of the accounts below, then upload the screenshot and enter your details for approval."}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-4">
                        {/* Amount */}
                        <div className="bg-muted p-4 rounded-xl flex items-center justify-between border">
                            <span className="text-sm font-medium text-muted-foreground">
                                {dir === 'rtl' ? "المبلغ المطلوب:" : "Amount to Transfer:"}
                            </span>
                            <span className="text-2xl font-bold font-mono text-primary">
                                {currency}{(manualFee ? manualFee.amount - manualFee.paid_amount : 0).toLocaleString()}
                            </span>
                        </div>

                        {/* Method Selection */}
                        <div className="space-y-3">
                            <Label className="text-sm font-medium">
                                {dir === 'rtl' ? "اختر طريقة الدفع:" : "Choose payment method:"}
                            </Label>
                            <RadioGroup 
                                value={manualMethod} 
                                onValueChange={(v) => setManualMethod(v as 'vodafone_cash' | 'instapay' | 'bank_transfer')}
                                className="grid grid-cols-2 gap-3"
                            >
                                <div className={cn(
                                    "flex items-center gap-3 rounded-xl border-2 p-4 cursor-pointer transition-all",
                                    manualMethod === 'vodafone_cash' 
                                        ? "border-red-500 bg-red-50 dark:bg-red-950/20" 
                                        : "border-border hover:border-red-200"
                                )}>
                                    <RadioGroupItem value="vodafone_cash" id="vodafone_cash" className="sr-only" />
                                    <div className="flex items-center gap-3 w-full" onClick={() => setManualMethod('vodafone_cash')}>
                                        <div className="w-10 h-10 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                                            <Smartphone className="w-5 h-5 text-red-600" />
                                        </div>
                                        <div>
                                            <p className="font-bold text-sm">{dir === 'rtl' ? 'محفظة' : 'Wallet'}</p>
                                            <p className="text-xs text-muted-foreground">Vodafone Cash</p>
                                        </div>
                                        {manualMethod === 'vodafone_cash' && (
                                            <Check className="w-4 h-4 text-red-600 ms-auto" />
                                        )}
                                    </div>
                                </div>
                                <div className={cn(
                                    "flex items-center gap-3 rounded-xl border-2 p-4 cursor-pointer transition-all",
                                    manualMethod === 'instapay' 
                                        ? "border-blue-500 bg-blue-50 dark:bg-blue-950/20" 
                                        : "border-border hover:border-blue-200"
                                )}>
                                    <RadioGroupItem value="instapay" id="instapay" className="sr-only" />
                                    <div className="flex items-center gap-3 w-full" onClick={() => setManualMethod('instapay')}>
                                        <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                                            <Landmark className="w-5 h-5 text-blue-600" />
                                        </div>
                                        <div>
                                            <p className="font-bold text-sm">InstaPay</p>
                                            <p className="text-xs text-muted-foreground">{dir === 'rtl' ? 'انستا باي' : 'InstaPay'}</p>
                                        </div>
                                        {manualMethod === 'instapay' && (
                                            <Check className="w-4 h-4 text-blue-600 ms-auto" />
                                        )}
                                    </div>
                                </div>
                                <div className={cn(
                                    "flex items-center gap-3 rounded-xl border-2 p-4 cursor-pointer transition-all",
                                    manualMethod === 'bank_transfer' 
                                        ? "border-green-500 bg-green-50 dark:bg-green-950/20" 
                                        : "border-border hover:border-green-200"
                                )}>
                                    <RadioGroupItem value="bank_transfer" id="bank_transfer" className="sr-only" />
                                    <div className="flex items-center gap-3 w-full" onClick={() => setManualMethod('bank_transfer')}>
                                        <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                                            <Building2 className="w-5 h-5 text-green-600" />
                                        </div>
                                        <div>
                                            <p className="font-bold text-sm">{dir === 'rtl' ? 'تحويل بنكي' : 'Bank Transfer'}</p>
                                            <p className="text-xs text-muted-foreground">{dir === 'rtl' ? 'بنك' : 'Bank'}</p>
                                        </div>
                                        {manualMethod === 'bank_transfer' && (
                                            <Check className="w-4 h-4 text-green-600 ms-auto" />
                                        )}
                                    </div>
                                </div>
                            </RadioGroup>
                        </div>

                        {/* School Account Details */}
                        {manualMethod === 'vodafone_cash' ? (
                            <div className="space-y-2">
                                <Label className="text-sm font-medium">
                                    {dir === 'rtl' ? "حول إلى رقم فودافون كاش:" : "Transfer to Vodafone Cash:"}
                                </Label>
                                <div className="bg-secondary p-3 rounded-xl border space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="font-mono font-bold tracking-widest text-lg">{schoolPaymentInfo.vodafone_cash}</span>
                                        <Badge variant="outline" className="bg-red-500/10 text-red-600 border-red-200">Vodafone Cash</Badge>
                                    </div>
                                    {schoolPaymentInfo.vodafone_cash_name && (
                                        <div className="text-xs text-muted-foreground border-t pt-2 mt-1">
                                            {dir === 'rtl' ? "الاسم:" : "Account Holder:"} <span className="font-bold text-foreground">{schoolPaymentInfo.vodafone_cash_name}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : manualMethod === 'instapay' ? (
                            <div className="space-y-2">
                                <Label className="text-sm font-medium">
                                    {dir === 'rtl' ? "حول إلى حساب انستا باي:" : "Transfer to InstaPay:"}
                                </Label>
                                <div className="bg-secondary p-3 rounded-xl border space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="font-mono font-bold tracking-widest text-lg">{schoolPaymentInfo.instapay}</span>
                                        <Badge variant="outline" className="bg-blue-500/10 text-blue-600 border-blue-200">InstaPay</Badge>
                                    </div>
                                    {schoolPaymentInfo.instapay_name && (
                                        <div className="text-xs text-muted-foreground border-t pt-2 mt-1">
                                            {dir === 'rtl' ? "الاسم:" : "Account Holder:"} <span className="font-bold text-foreground">{schoolPaymentInfo.instapay_name}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-2">
                                <Label className="text-sm font-medium">
                                    {dir === 'rtl' ? "حول إلى الحساب البنكي:" : "Transfer to Bank Account:"}
                                </Label>
                                <div className="bg-secondary p-3 rounded-xl border space-y-2">
                                    {schoolPaymentInfo.bank_name && (
                                        <div className="flex items-center justify-between">
                                            <span className="font-bold text-sm">{schoolPaymentInfo.bank_name}</span>
                                            <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-200">{dir === 'rtl' ? 'تحويل بنكي' : 'Bank Transfer'}</Badge>
                                        </div>
                                    )}
                                    {schoolPaymentInfo.bank_account_number && (
                                        <div className="text-xs text-muted-foreground border-t pt-2 mt-1">
                                            {dir === 'rtl' ? "رقم الحساب:" : "Account Number:"} <span className="font-mono font-bold text-foreground tracking-widest">{schoolPaymentInfo.bank_account_number}</span>
                                        </div>
                                    )}
                                    {schoolPaymentInfo.bank_account_holder && (
                                        <div className="text-xs text-muted-foreground border-t pt-2 mt-1">
                                            {dir === 'rtl' ? "صاحب الحساب:" : "Account Holder:"} <span className="font-bold text-foreground">{schoolPaymentInfo.bank_account_holder}</span>
                                        </div>
                                    )}
                                    {schoolPaymentInfo.bank_notes && (
                                        <div className="text-xs text-muted-foreground border-t pt-2 mt-1">
                                            {dir === 'rtl' ? "ملاحظات:" : "Notes:"} <span className="font-medium text-foreground">{schoolPaymentInfo.bank_notes}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Sender Details */}
                        <div className="space-y-1">
                            <Label className="text-sm font-medium">
                                {manualMethod === 'instapay' 
                                    ? (dir === 'rtl' ? "يوزر انستا باي المحول منه:" : "Your InstaPay Username:")
                                    : manualMethod === 'bank_transfer'
                                    ? (dir === 'rtl' ? "رقم الحساب المحول منه:" : "Your Account Number:")
                                    : (dir === 'rtl' ? "رقم المحفظة المحول منها:" : "Your Wallet Number:")}
                            </Label>
                            <input
                                type="text"
                                className={cn(
                                    "flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
                                    validationErrors.senderPhone 
                                        ? "border-destructive focus-visible:ring-destructive" 
                                        : "border-input focus-visible:ring-ring"
                                )}
                                placeholder={manualMethod === 'instapay' ? "username@instapay" : manualMethod === 'bank_transfer' ? "EGXXXXXXXXXXXX" : "01X XXXX XXXX"}
                                value={senderPhone}
                                onChange={(e) => {
                                    setSenderPhone(e.target.value);
                                    if (validationErrors.senderPhone) {
                                        setValidationErrors(prev => ({ ...prev, senderPhone: "" }));
                                    }
                                }}
                            />
                            {validationErrors.senderPhone && (
                                <p className="text-xs text-red-500 font-medium mt-1">{validationErrors.senderPhone}</p>
                            )}
                        </div>

                        <div className="space-y-1">
                            <Label className="text-sm font-medium">
                                {dir === 'rtl' ? "الاسم المسجل بالحساب المحول منه:" : "Account Registered Name:"}
                            </Label>
                            <input
                                type="text"
                                className={cn(
                                    "flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
                                    validationErrors.senderName 
                                        ? "border-destructive focus-visible:ring-destructive" 
                                        : "border-input focus-visible:ring-ring"
                                )}
                                placeholder={dir === 'rtl' ? "محمد أحمد" : "John Doe"}
                                value={senderName}
                                onChange={(e) => {
                                    setSenderName(e.target.value);
                                    if (validationErrors.senderName) {
                                        setValidationErrors(prev => ({ ...prev, senderName: "" }));
                                    }
                                }}
                            />
                            {validationErrors.senderName && (
                                <p className="text-xs text-red-500 font-medium mt-1">{validationErrors.senderName}</p>
                            )}
                        </div>

                        {/* Screenshot */}
                        <div className="space-y-1">
                            <Label className="text-sm font-medium">
                                {dir === 'rtl' ? "إرفاق صورة التحويل:" : "Upload Screenshot:"}
                            </Label>
                            <input
                                type="file"
                                accept="image/*"
                                className={cn(
                                    "flex h-10 w-full rounded-md border bg-background px-3 py-2 text-sm file:border-0 file:bg-transparent file:text-sm file:font-medium",
                                    validationErrors.screenshot 
                                        ? "border-destructive focus-visible:ring-destructive" 
                                        : "border-input focus-visible:ring-ring"
                                )}
                                onChange={(e) => {
                                    setScreenshotFile(e.target.files?.[0] || null);
                                    if (validationErrors.screenshot) {
                                        setValidationErrors(prev => ({ ...prev, screenshot: "" }));
                                    }
                                }}
                            />
                            {validationErrors.screenshot && (
                                <p className="text-xs text-red-500 font-medium mt-1">{validationErrors.screenshot}</p>
                            )}
                        </div>
                    </div>

                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setIsManualModalOpen(false)}>{t("cancel")}</Button>
                        <Button
                            className="bg-emerald-600 hover:bg-emerald-700 text-white"
                            disabled={isProcessing}
                            onClick={handleManualSubmit}
                        >
                            {isProcessing ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    {dir === 'rtl' ? "جاري الإرسال..." : "Submitting..."}
                                </>
                            ) : (
                                <>
                                    <Check className="w-4 h-4 mr-2" />
                                    {dir === 'rtl' ? "إرسال طلب التحقق" : "Submit Verification Request"}
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}

function Loader2(props: any) {
    return (
        <svg
            {...props}
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M21 12a9 9 0 1 1-6.219-8.56" />
        </svg>
    )
}
