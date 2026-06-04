"use client"

import { useState, useEffect, useCallback } from "react"
import { useLanguage } from "@/context/LanguageContext"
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
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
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
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    Banknote,
    Search,
    CreditCard,
    Receipt,
    CheckCircle2,
    AlertCircle,
    Users,
    ArrowLeft,
    Wallet,
    Building2,
    Smartphone,
    Clock,
    ChevronDown,
    X
} from "lucide-react"
import { toast } from "sonner"
import { format } from "date-fns"
import { LoadingSpinner } from "@/components/shared"
import { cn } from "@/lib/utils"
import Link from "next/link"

interface StudentInfo {
    _id: string
    student_code: string
    fee_status: string
    user_id: {
        _id: string
        personal_info: {
            first_name: string
            last_name: string
        }
        email?: string
    }
    class_id?: {
        class_name: string
        grade: string
        section: string
    }
}

interface Payment {
    _id: string
    amount: number
    payment_date: string
    payment_method: string
    transaction_id?: string
    received_by?: {
        personal_info: {
            first_name: string
            last_name: string
        }
    }
    notes?: string
}

interface Fee {
    _id: string
    student_id: StudentInfo
    fee_type: string
    description: string
    amount: number
    paid_amount: number
    due_date: string
    status: 'paid' | 'pending' | 'overdue' | 'partial' | 'cancelled' | 'pending_approval'
    academic_year: string
    term: string
    payments: Payment[]
    created_by?: {
        personal_info: {
            first_name: string
            last_name: string
        }
    }
}

export default function AdminFeesManagePage() {
    const { t, dir } = useLanguage()
    const { user } = useAppSelector((state) => state.auth)

    // State
    const [fees, setFees] = useState<Fee[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState("")
    const [statusFilter, setStatusFilter] = useState<string>("all")
    const [selectedFee, setSelectedFee] = useState<Fee | null>(null)
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false)
    const [isProcessing, setIsProcessing] = useState(false)
    const [paymentHistoryFee, setPaymentHistoryFee] = useState<Fee | null>(null)

    // Payment form
    const [paymentAmount, setPaymentAmount] = useState("")
    const [paymentMethod, setPaymentMethod] = useState("cash")
    const [transactionId, setTransactionId] = useState("")
    const [paymentNotes, setPaymentNotes] = useState("")

    // Pagination
    const [currentPage, setCurrentPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)

    const fetchFees = useCallback(async (page = 1) => {
        try {
            setLoading(true)
            const params: any = { page, limit: 20 }
            if (statusFilter !== "all") params.status = statusFilter

            const res = await api.get('/fees', { params })
            if (res.data.success) {
                setFees(res.data.data.fees)
                setTotalPages(res.data.data.pagination.total_pages)
                setCurrentPage(res.data.data.pagination.current_page)
            }
        } catch (error) {
            toast.error(t("failedToFetchFees"))
        } finally {
            setLoading(false)
        }
    }, [statusFilter, t])

    useEffect(() => {
        fetchFees(1)
    }, [fetchFees])

    const handleRecordPayment = async () => {
        if (!selectedFee || !paymentAmount) return

        const amount = parseFloat(paymentAmount)
        const remaining = selectedFee.amount - selectedFee.paid_amount

        if (amount <= 0) {
            toast.error(t("amountMustBePositive"))
            return
        }
        if (amount > remaining) {
            toast.error(t("amountExceedsBalance").replace('{amount}', remaining.toString()))
            return
        }

        try {
            setIsProcessing(true)
            const res = await api.post('/fees/payment', {
                fee_id: selectedFee._id,
                amount,
                payment_method: paymentMethod,
                transaction_id: transactionId || `MANUAL-${Date.now()}`,
                notes: paymentNotes
            })

            if (res.data.success) {
                toast.success(t("paymentRecordedSuccess"))
                setIsPaymentModalOpen(false)
                resetPaymentForm()
                fetchFees(currentPage)
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || t("failedToRecordPayment"))
        } finally {
            setIsProcessing(false)
        }
    }

    const resetPaymentForm = () => {
        setPaymentAmount("")
        setPaymentMethod("cash")
        setTransactionId("")
        setPaymentNotes("")
        setSelectedFee(null)
    }

    const openPaymentModal = (fee: Fee) => {
        setSelectedFee(fee)
        setPaymentAmount((fee.amount - fee.paid_amount).toString())
        setIsPaymentModalOpen(true)
    }

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'paid': return <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 dark:border-emerald-800/40 font-semibold">{t("paid")}</Badge>
            case 'pending': return <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 dark:border-amber-800/40 font-semibold">{t("pendingFees").split(' ')[0]}</Badge>
            case 'overdue': return <Badge className="bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20 dark:border-red-800/40 font-bold uppercase text-[10px]">{t("overdueFees").split(' ')[0]}</Badge>
            case 'partial': return <Badge className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20 dark:border-blue-800/40 font-semibold">{t("partialFees").split(' ')[0]}</Badge>
            case 'cancelled': return <Badge className="bg-muted/10 text-muted-foreground border-muted/20">{t("cancelledStatus")}</Badge>
            case 'pending_approval': return <Badge className="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20 dark:border-indigo-800/40 font-bold uppercase text-[10px]">{t("pendingApproval") || "Approval"}</Badge>
            default: return <Badge variant="outline">{status}</Badge>
        }
    }

    const getPaymentMethodIcon = (method: string) => {
        switch (method) {
            case 'cash': return <Banknote className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
            case 'bank_transfer': return <Building2 className="w-4 h-4 text-blue-500 dark:text-blue-400" />
            case 'online': return <CreditCard className="w-4 h-4 text-purple-500 dark:text-purple-400" />
            case 'mobile_wallet': return <Smartphone className="w-4 h-4 text-orange-500 dark:text-orange-400" />
            default: return <Wallet className="w-4 h-4 text-muted-foreground" />
        }
    }

    const getStudentName = (fee: Fee) => {
        if (!fee.student_id?.user_id?.personal_info) return t("unknownStudent")
        const { first_name, last_name } = fee.student_id.user_id.personal_info
        return `${first_name} ${last_name}`
    }

    const getPaymentMethodLabel = (method: string) => {
        switch (method) {
            case 'cash': return t("cashMethod")
            case 'bank_transfer': return t("bankTransferMethod")
            case 'mobile_wallet': return t("mobileWalletMethod")
            case 'online': return t("onlineMethod")
            default: return method.replace('_', ' ')
        }
    }

    // Filter by search
    const filteredFees = fees.filter(fee => {
        if (!searchQuery) return true
        const name = getStudentName(fee).toLowerCase()
        const code = fee.student_id?.student_code?.toLowerCase() || ""
        const q = searchQuery.toLowerCase()
        return name.includes(q) || code.includes(q) || fee.fee_type.includes(q)
    })

    // Stats
    const stats = {
        totalFees: fees.length,
        pendingCount: fees.filter(f => f.status === 'pending' || f.status === 'overdue').length,
        totalDue: fees.reduce((sum, f) => sum + (f.amount - f.paid_amount), 0),
        paidToday: 0
    }

    if (loading && fees.length === 0) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <LoadingSpinner />
            </div>
        )
    }

    return (
        <div className="p-4 md:p-8 space-y-8" dir={dir}>
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">
                        {t("feeManagement")}
                    </h1>
                    <p className="text-muted-foreground">
                        {t("recordManualPayments")}
                    </p>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="bg-gradient-to-br from-blue-500/5 to-blue-500/10 border-blue-500/20">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                            <Receipt className="w-4 h-4" />
                            {t("totalFees")}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalFees}</div>
                    </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-amber-500/5 to-amber-500/10 border-amber-500/20">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                            <AlertCircle className="w-4 h-4" />
                            {t("pendingOverdue")}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-amber-600">{stats.pendingCount}</div>
                    </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-red-500/5 to-red-500/10 border-red-500/20">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                            <Banknote className="w-4 h-4" />
                            {t("totalDue")}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-red-600">
                            {stats.totalDue.toLocaleString()} {dir === 'rtl' ? 'ج.م' : 'LE'}
                        </div>
                    </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-emerald-500/5 to-emerald-500/10 border-emerald-500/20">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4" />
                            {t("paid")}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-emerald-600">
                            {fees.filter(f => f.status === 'paid').length}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder={t("searchFees")}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="ps-10"
                    />
                </div>
                <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setCurrentPage(1) }}>
                    <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder={t("filter")} />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">{t("allStatuses")}</SelectItem>
                        <SelectItem value="pending">{t("pendingFees").split(' ')[0]}</SelectItem>
                        <SelectItem value="overdue">{t("overdueFees").split(' ')[0]}</SelectItem>
                        <SelectItem value="partial">{t("partialFees").split(' ')[0]}</SelectItem>
                        <SelectItem value="paid">{t("paid")}</SelectItem>
                        <SelectItem value="pending_approval">{t("pendingApproval") || "Pending Approval"}</SelectItem>
                        <SelectItem value="cancelled">{t("cancelledStatus")}</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {/* Fees Table */}
            <Card>
                <CardContent className="p-0">
                    {filteredFees.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-20 text-center">
                            <Receipt className="w-12 h-12 text-muted-foreground/30 mb-4" />
                            <h3 className="text-lg font-semibold">{t("noFeesFound")}</h3>
                            <p className="text-sm text-muted-foreground">
                                {t("noFeesDesc")}
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b bg-muted/30">
                                        <th className="text-start p-4 text-sm font-medium text-muted-foreground">{t("student")}</th>
                                        <th className="text-start p-4 text-sm font-medium text-muted-foreground">{t("feeSummaryType")}</th>
                                        <th className="text-start p-4 text-sm font-medium text-muted-foreground">{t("amount")}</th>
                                        <th className="text-start p-4 text-sm font-medium text-muted-foreground">{t("paid")}</th>
                                        <th className="text-start p-4 text-sm font-medium text-muted-foreground">{t("remainingBalance")}</th>
                                        <th className="text-start p-4 text-sm font-medium text-muted-foreground">{t("dueDate") || "Due Date"}</th>
                                        <th className="text-start p-4 text-sm font-medium text-muted-foreground">{t("status")}</th>
                                        <th className="text-start p-4 text-sm font-medium text-muted-foreground">{t("actions")}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredFees.map((fee) => {
                                        const remaining = fee.amount - fee.paid_amount
                                        const isPayable = fee.status !== 'paid' && fee.status !== 'cancelled'
                                        return (
                                            <tr key={fee._id} className="border-b hover:bg-muted/20 transition-colors">
                                                <td className="p-4">
                                                    <div>
                                                        <p className="font-medium text-sm">{getStudentName(fee)}</p>
                                                        <p className="text-xs text-muted-foreground">
                                                            {fee.student_id?.student_code || "—"}
                                                            {fee.student_id?.class_id && ` • ${fee.student_id.class_id.class_name}`}
                                                        </p>
                                                    </div>
                                                </td>
                                                <td className="p-4">
                                                    <span className="text-sm capitalize font-medium">{fee.fee_type}</span>
                                                    {fee.description && (
                                                        <p className="text-xs text-muted-foreground line-clamp-1">{fee.description}</p>
                                                    )}
                                                </td>
                                                <td className="p-4">
                                                    <span className="text-sm font-bold">{fee.amount.toLocaleString()} {dir === 'rtl' ? 'ج.م' : 'LE'}</span>
                                                </td>
                                                <td className="p-4">
                                                    <span className="text-sm font-medium text-emerald-600">
                                                        {fee.paid_amount.toLocaleString()} {dir === 'rtl' ? 'ج.م' : 'LE'}
                                                    </span>
                                                </td>
                                                <td className="p-4">
                                                    <span className={cn(
                                                        "text-sm font-bold",
                                                        remaining > 0 ? "text-red-600" : "text-emerald-600"
                                                    )}>
                                                        {remaining.toLocaleString()} {dir === 'rtl' ? 'ج.م' : 'LE'}
                                                    </span>
                                                </td>
                                                <td className="p-4 text-sm text-muted-foreground">
                                                    {format(new Date(fee.due_date), 'dd/MM/yyyy')}
                                                </td>
                                                <td className="p-4">
                                                    {getStatusBadge(fee.status)}
                                                </td>
                                                <td className="p-4">
                                                    <div className="flex items-center gap-2">
                                                        {isPayable && (
                                                            <Button
                                                                size="sm"
                                                                className={cn(
                                                                    "gap-1.5 text-white",
                                                                    fee.status === 'pending_approval' 
                                                                        ? "bg-indigo-600 hover:bg-indigo-700" 
                                                                        : "bg-emerald-600 hover:bg-emerald-700"
                                                                )}
                                                                onClick={() => openPaymentModal(fee)}
                                                            >
                                                                {fee.status === 'pending_approval' ? (
                                                                    <>
                                                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                                                        {t("approve") || "Approve"}
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        <Banknote className="w-3.5 h-3.5" />
                                                                        {t("recordPayment")}
                                                                    </>
                                                                )}
                                                            </Button>
                                                        )}
                                                        {fee.payments && fee.payments.length > 0 && (
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                className="gap-1.5"
                                                                onClick={() => setPaymentHistoryFee(fee)}
                                                            >
                                                                <Clock className="w-3.5 h-3.5" />
                                                                {t("paymentHistory")}
                                                            </Button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </CardContent>

                {/* Pagination */}
                {totalPages > 1 && (
                    <CardFooter className="flex items-center justify-between border-t p-4">
                        <p className="text-sm text-muted-foreground">
                            {t("pageOf").replace('{current}', currentPage.toString()).replace('{total}', totalPages.toString())}
                        </p>
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => fetchFees(currentPage - 1)}
                                disabled={currentPage <= 1}
                            >
                                {t("previousPage")}
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => fetchFees(currentPage + 1)}
                                disabled={currentPage >= totalPages}
                            >
                                {t("nextPage")}
                            </Button>
                        </div>
                    </CardFooter>
                )}
            </Card>

            {/* Record Payment Dialog */}
            <Dialog open={isPaymentModalOpen} onOpenChange={(open) => { if (!open) { setIsPaymentModalOpen(false); resetPaymentForm() } }}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-xl">
                            <Banknote className="w-5 h-5 text-emerald-500" />
                            {t("recordManualPayment")}
                        </DialogTitle>
                        <DialogDescription>
                            {t("recordingPaymentFor")} <span className="font-semibold text-foreground">{selectedFee && getStudentName(selectedFee)}</span>
                        </DialogDescription>
                    </DialogHeader>

                    {selectedFee && (
                        <div className="space-y-6">
                            {/* Fee Summary */}
                            <div className="bg-muted/30 rounded-xl p-4 space-y-2">
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">{t("feeSummaryType")}:</span>
                                    <span className="font-medium capitalize">{selectedFee.fee_type}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">{t("totalAmount")}:</span>
                                    <span className="font-bold">{selectedFee.amount.toLocaleString()} {dir === 'rtl' ? 'ج.م' : 'LE'}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">{t("alreadyPaid")}:</span>
                                    <span className="font-medium text-emerald-600">{selectedFee.paid_amount.toLocaleString()} {dir === 'rtl' ? 'ج.م' : 'LE'}</span>
                                </div>
                                <div className="border-t my-2" />
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground font-semibold">{t("remainingBalance")}:</span>
                                    <span className="font-bold text-lg text-red-600">
                                        {(selectedFee.amount - selectedFee.paid_amount).toLocaleString()} {dir === 'rtl' ? 'ج.م' : 'LE'}
                                    </span>
                                </div>
                            </div>

                            {/* Payment Amount */}
                            <div className="space-y-2">
                                <Label htmlFor="pay-amount" className="font-medium">{t("paymentAmountLE")}</Label>
                                <Input
                                    id="pay-amount"
                                    type="number"
                                    value={paymentAmount}
                                    onChange={(e) => setPaymentAmount(e.target.value)}
                                    placeholder={t("enterAmount")}
                                    min={1}
                                    max={selectedFee.amount - selectedFee.paid_amount}
                                    className="text-lg font-bold"
                                />
                                <div className="flex gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="text-xs"
                                        onClick={() => setPaymentAmount((selectedFee.amount - selectedFee.paid_amount).toString())}
                                    >
                                        {t("fullAmount")}
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="text-xs"
                                        onClick={() => setPaymentAmount(((selectedFee.amount - selectedFee.paid_amount) / 2).toString())}
                                    >
                                        {t("halfAmount")}
                                    </Button>
                                </div>
                            </div>

                            {/* Payment Method */}
                            <div className="space-y-2">
                                <Label className="font-medium">{t("paymentMethod")}</Label>
                                <div className="grid grid-cols-2 gap-3">
                                    {[
                                        { value: 'cash', label: t("cashMethod"), icon: Banknote, color: 'emerald' },
                                        { value: 'bank_transfer', label: t("bankTransferMethod"), icon: Building2, color: 'blue' },
                                        { value: 'mobile_wallet', label: t("mobileWalletMethod"), icon: Smartphone, color: 'orange' },
                                        { value: 'online', label: t("onlineMethod"), icon: CreditCard, color: 'purple' },
                                    ].map(method => (
                                        <button
                                            key={method.value}
                                            type="button"
                                            onClick={() => setPaymentMethod(method.value)}
                                            className={cn(
                                                "flex items-center gap-2.5 p-3 rounded-xl border-2 transition-all text-sm font-medium",
                                                paymentMethod === method.value
                                                    ? "border-primary bg-primary/5 text-primary shadow-sm"
                                                    : "border-muted hover:border-muted-foreground/30 text-muted-foreground hover:bg-muted/30"
                                            )}
                                        >
                                            <method.icon className="w-4 h-4" />
                                            {method.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Transaction ID */}
                            <div className="space-y-2">
                                <Label htmlFor="txn-id" className="font-medium">
                                    {t("transactionReceiptNo")} <span className="text-muted-foreground font-normal">({t("optional")})</span>
                                </Label>
                                <Input
                                    id="txn-id"
                                    value={transactionId}
                                    onChange={(e) => setTransactionId(e.target.value)}
                                    placeholder="e.g. REC-001, Bank ref #..."
                                />
                            </div>

                            {/* Notes */}
                            <div className="space-y-2">
                                <Label htmlFor="pay-notes" className="font-medium">
                                    {t("notes")} <span className="text-muted-foreground font-normal">({t("optional")})</span>
                                </Label>
                                <Textarea
                                    id="pay-notes"
                                    value={paymentNotes}
                                    onChange={(e) => setPaymentNotes(e.target.value)}
                                    placeholder="..."
                                    rows={2}
                                />
                            </div>
                        </div>
                    )}

                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button
                            variant="ghost"
                            onClick={() => { setIsPaymentModalOpen(false); resetPaymentForm() }}
                            disabled={isProcessing}
                        >
                            {t("cancel")}
                        </Button>
                        <Button
                            className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2 px-6"
                            disabled={!paymentAmount || parseFloat(paymentAmount) <= 0 || isProcessing}
                            onClick={handleRecordPayment}
                        >
                            {isProcessing ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    {t("processingPayment")}
                                </>
                            ) : (
                                <>
                                    <CheckCircle2 className="w-4 h-4" />
                                    {t("confirmPayment")}
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Payment History Dialog */}
            <Dialog open={!!paymentHistoryFee} onOpenChange={(open) => !open && setPaymentHistoryFee(null)}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Clock className="w-5 h-5 text-blue-500" />
                            {t("paymentHistory")}
                        </DialogTitle>
                        <DialogDescription>
                            {paymentHistoryFee && (
                                <>
                                    {getStudentName(paymentHistoryFee)} — <span className="capitalize">{paymentHistoryFee.fee_type}</span>
                                </>
                            )}
                        </DialogDescription>
                    </DialogHeader>

                    {paymentHistoryFee && (
                        <div className="space-y-3 max-h-[400px] overflow-y-auto">
                            {paymentHistoryFee.payments?.map((payment, idx) => (
                                <div key={payment._id || idx} className="flex items-start gap-3 p-3 bg-muted/20 rounded-xl border">
                                    <div className="mt-0.5">
                                        {getPaymentMethodIcon(payment.payment_method)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex justify-between items-start">
                                            <div>
                                                <p className="text-sm font-semibold">{getPaymentMethodLabel(payment.payment_method)}</p>
                                                <p className="text-xs text-muted-foreground">
                                                    {format(new Date(payment.payment_date), 'dd/MM/yyyy HH:mm')}
                                                </p>
                                            </div>
                                            <span className="text-sm font-bold text-emerald-600">
                                                +{payment.amount.toLocaleString()} {dir === 'rtl' ? 'ج.م' : 'LE'}
                                            </span>
                                        </div>
                                        {payment.transaction_id && (
                                            <p className="text-xs text-muted-foreground mt-1">
                                                {t("receiptRef")}: {payment.transaction_id}
                                            </p>
                                        )}
                                        {payment.received_by && (
                                            <p className="text-xs text-muted-foreground">
                                                {t("receivedBy")}: {payment.received_by?.personal_info?.first_name} {payment.received_by?.personal_info?.last_name}
                                            </p>
                                        )}
                                        {payment.notes && (
                                            <p className="text-xs text-muted-foreground mt-1 italic">"{payment.notes}"</p>
                                        )}
                                    </div>
                                </div>
                            ))}

                            {(!paymentHistoryFee.payments || paymentHistoryFee.payments.length === 0) && (
                                <div className="text-center py-8 text-muted-foreground">
                                    {t("noPaymentsRecorded")}
                                </div>
                            )}
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    )
}
