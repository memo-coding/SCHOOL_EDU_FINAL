"use client"

import { useState, useEffect, useCallback } from "react"
import { useLanguage } from "@/context/LanguageContext"
import { useTheme } from "@/context/ThemeContext"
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
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
} from "@/components/ui/tabs"
import {
    Search,
    Clock,
    CheckCircle2,
    XCircle,
    AlertCircle,
    User,
    Phone,
    Image as ImageIcon,
    Banknote,
    Receipt,
    Smartphone,
    ShieldCheck,
    ChevronLeft,
    ChevronRight,
    Wallet,
    Building2,
    Landmark,
    Filter,
    X
} from "lucide-react"
import { toast } from "sonner"
import { format } from "date-fns"
import { LoadingSpinner } from "@/components/shared"
import { cn } from "@/lib/utils"
import Image from "next/image"

interface StudentInfo {
    _id: string
    student_code: string
    user_id: {
        personal_info: {
            first_name: string
            last_name: string
        }
        email?: string
    }
}

interface ApprovalFee {
    _id: string
    student_id: StudentInfo
    fee_type: string
    description: string
    amount: number
    paid_amount: number
    due_date: string
    status: string
    academic_year: string
    term: string
    payment_method: string
    sender_phone: string
    sender_name: string
    screenshot_image: string
    rejection_reason?: string
    notes?: string
    student_name?: string
    student_code?: string
    created_by?: {
        personal_info: {
            first_name: string
            last_name: string
        }
    }
    createdAt: string
    updatedAt: string
    payments?: any[]
}

export default function ApprovalsPage() {
    const { t, dir } = useLanguage()
    const { theme } = useTheme()
    const [approvals, setApprovals] = useState<ApprovalFee[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState("")
    const [activeTab, setActiveTab] = useState("pending")
    const [currentPage, setCurrentPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)

    const [selectedApproval, setSelectedApproval] = useState<ApprovalFee | null>(null)
    const [isApproveDialogOpen, setIsApproveDialogOpen] = useState(false)
    const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false)
    const [isImageViewerOpen, setIsImageViewerOpen] = useState(false)
    const [rejectionReason, setRejectionReason] = useState("")
    const [isProcessing, setIsProcessing] = useState(false)
    const [filterMethod, setFilterMethod] = useState("all")
    const [filterFeeType, setFilterFeeType] = useState("all")
    const [filterDateFrom, setFilterDateFrom] = useState("")
    const [filterDateTo, setFilterDateTo] = useState("")
    const [filterFeeStatus, setFilterFeeStatus] = useState("all")

    const fetchApprovals = useCallback(async (page = 1, tab = activeTab) => {
        try {
            setLoading(true)
            const params: any = { page, limit: 20 }
            if (tab === "processed") params.status = "processed"
            if (searchQuery) params.search = searchQuery
            if (filterMethod && filterMethod !== "all") params.payment_method = filterMethod
            if (filterFeeType && filterFeeType !== "all") params.fee_type = filterFeeType
            if (filterDateFrom) params.startDate = filterDateFrom
            if (filterDateTo) params.endDate = filterDateTo
            if (filterFeeStatus && filterFeeStatus !== "all") params.fee_status = filterFeeStatus

            const res = await api.get("/fees/approvals", { params })
            if (res.data.success) {
                setApprovals(res.data.data.approvals)
                setTotalPages(res.data.data.pagination.total_pages)
                setCurrentPage(res.data.data.pagination.current_page)
            }
        } catch (error) {
            toast.error(t("failedToFetchApprovals") || "Failed to fetch approvals")
        } finally {
            setLoading(false)
        }
    }, [activeTab, searchQuery, filterMethod, filterFeeType, filterDateFrom, filterDateTo, filterFeeStatus, t])

    useEffect(() => {
        fetchApprovals(1, activeTab)
    }, [activeTab, fetchApprovals])

    useEffect(() => {
        setCurrentPage(1)
    }, [filterMethod, filterFeeType, filterDateFrom, filterDateTo, filterFeeStatus])

    const handleApprove = async () => {
        if (!selectedApproval) return
        try {
            setIsProcessing(true)
            const res = await api.post(`/fees/${selectedApproval._id}/approve`, {
                notes: t("approvedByAdmin") || "Approved by admin"
            })
            if (res.data.success) {
                toast.success(t("approvalSuccess") || "Payment approved successfully")
                setIsApproveDialogOpen(false)
                setSelectedApproval(null)
                fetchApprovals(currentPage)
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || t("operationFailed"))
        } finally {
            setIsProcessing(false)
        }
    }

    const handleReject = async () => {
        if (!selectedApproval) return
        try {
            setIsProcessing(true)
            const res = await api.post(`/fees/${selectedApproval._id}/reject`, {
                rejection_reason: rejectionReason || t("rejectedByAdmin") || "Rejected by admin"
            })
            if (res.data.success) {
                toast.success(t("rejectionSuccess") || "Payment rejected")
                setIsRejectDialogOpen(false)
                setSelectedApproval(null)
                setRejectionReason("")
                fetchApprovals(currentPage)
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || t("operationFailed"))
        } finally {
            setIsProcessing(false)
        }
    }

    const openApproveDialog = (approval: ApprovalFee) => {
        setSelectedApproval(approval)
        setIsApproveDialogOpen(true)
    }

    const openRejectDialog = (approval: ApprovalFee) => {
        setSelectedApproval(approval)
        setRejectionReason("")
        setIsRejectDialogOpen(true)
    }

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'pending_approval':
                return <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 border-amber-300 dark:border-amber-700 font-semibold">{t("pendingApproval") || "Pending"}</Badge>
            case 'paid':
                return <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700 font-semibold">{t("approved") || "Approved"}</Badge>
            case 'pending':
            case 'overdue':
                return <Badge className="bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300 border-red-300 dark:border-red-700 font-semibold">{t("rejected") || "Rejected"}</Badge>
            default:
                return <Badge variant="outline">{status}</Badge>
        }
    }

    const getFeeStatusBadge = (status: string, amount?: number, paid_amount?: number) => {
        if (status === 'pending_approval') {
            if (paid_amount && amount && paid_amount > 0 && paid_amount < amount) {
                return <Badge className="bg-blue-500 text-white border-blue-500 font-semibold">{t("partial") || "Partial"}</Badge>
            }
            return null
        }
        switch (status) {
            case 'paid':
                return <Badge className="bg-emerald-500 text-white border-emerald-500 font-semibold">{t("paid") || "Paid"}</Badge>
            case 'partial':
                return <Badge className="bg-blue-500 text-white border-blue-500 font-semibold">{t("partial") || "Partial"}</Badge>
            case 'pending':
                return <Badge className="bg-amber-500 text-white border-amber-500 font-semibold">{t("pendingFees") || "Pending"}</Badge>
            case 'overdue':
                return <Badge className="bg-red-500 text-white border-red-500 font-semibold">{t("overdueFees") || "Overdue"}</Badge>
            case 'cancelled':
                return <Badge className="bg-gray-500 text-white border-gray-500 font-semibold">{t("cancelled") || "Cancelled"}</Badge>
            default:
                return null
        }
    }

    const getStudentName = (fee: ApprovalFee) => {
        if (fee.student_name) return fee.student_name
        if (fee.student_id?.user_id?.personal_info) {
            const { first_name, last_name } = fee.student_id.user_id.personal_info
            return `${first_name} ${last_name}`
        }
        return t("unknownStudent")
    }

    const pendingCount = approvals.filter(a => a.status === 'pending_approval').length

    const getPaymentMethodIcon = (method: string) => {
        switch (method) {
            case 'vodafone_cash': return <Smartphone className="w-4 h-4 text-red-500 dark:text-red-400" />
            case 'manual_transfer': return <Landmark className="w-4 h-4 text-blue-500 dark:text-blue-400" />
            case 'bank_transfer': return <Building2 className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
            default: return <Wallet className="w-4 h-4" style={{ color: theme === 'dark' ? '#f3f4f6' : '#64748b' }} />
        }
    }

    const getPaymentMethodLabel = (method: string) => {
        switch (method) {
            case 'vodafone_cash': return 'Vodafone Cash'
            case 'manual_transfer': return 'InstaPay'
            case 'bank_transfer': return t("bankTransferMethod") || 'Bank Transfer'
            default: return method?.replace(/_/g, ' ') || ''
        }
    }

    const clearFilters = () => {
        setFilterMethod("all")
        setFilterFeeType("all")
        setFilterDateFrom("")
        setFilterDateTo("")
        setFilterFeeStatus("all")
        setCurrentPage(1)
    }

    const hasActiveFilters = filterMethod !== "all" || filterFeeType !== "all" || filterDateFrom || filterDateTo || filterFeeStatus !== "all"

    if (loading && approvals.length === 0) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <LoadingSpinner />
            </div>
        )
    }

    return (
        <div className="p-4 md:p-8 space-y-8" dir={dir}>
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
                    <ShieldCheck className="w-8 h-8 text-primary" />
                    {t("paymentApprovals") || "Payment Approvals"}
                </h1>
                <p className="text-muted-foreground text-lg">
                    {t("paymentApprovalsDesc") || "Review and manage manual payment verification requests"}
                </p>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-end gap-3 bg-muted/20 p-4 rounded-xl border">
                <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground">
                        {dir === 'rtl' ? 'طريقة الدفع' : 'Payment Method'}
                    </Label>
                    <Select value={filterMethod} onValueChange={setFilterMethod}>
                        <SelectTrigger className="w-40 h-9">
                            <SelectValue placeholder={dir === 'rtl' ? 'الكل' : 'All'} />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">{dir === 'rtl' ? 'الكل' : 'All'}</SelectItem>
                            <SelectItem value="vodafone_cash">Vodafone Cash</SelectItem>
                            <SelectItem value="manual_transfer">InstaPay</SelectItem>
                            <SelectItem value="bank_transfer">{t("bankTransferMethod") || 'Bank Transfer'}</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground">
                        {dir === 'rtl' ? 'نوع المصروف' : 'Fee Type'}
                    </Label>
                    <Select value={filterFeeType} onValueChange={setFilterFeeType}>
                        <SelectTrigger className="w-40 h-9">
                            <SelectValue placeholder={dir === 'rtl' ? 'الكل' : 'All'} />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">{dir === 'rtl' ? 'الكل' : 'All'}</SelectItem>
                            <SelectItem value="tuition">{t("tuition") || 'Tuition'}</SelectItem>
                            <SelectItem value="transportation">{t("transportation") || 'Transportation'}</SelectItem>
                            <SelectItem value="books">{t("books") || 'Books'}</SelectItem>
                            <SelectItem value="uniform">{t("uniform") || 'Uniform'}</SelectItem>
                            <SelectItem value="activities">{t("activities") || 'Activities'}</SelectItem>
                            <SelectItem value="other">{t("other") || 'Other'}</SelectItem>
                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-xs font-medium text-muted-foreground">
                                        {dir === 'rtl' ? 'حالة الدفع' : 'Payment Status'}
                                    </Label>
                                    <Select value={filterFeeStatus} onValueChange={setFilterFeeStatus}>
                                        <SelectTrigger className="w-40 h-9">
                                            <SelectValue placeholder={dir === 'rtl' ? 'الكل' : 'All'} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">{dir === 'rtl' ? 'الكل' : 'All'}</SelectItem>
                                            <SelectItem value="paid">{t("paid") || 'Paid'}</SelectItem>
                                            <SelectItem value="partial">{t("partial") || 'Partial'}</SelectItem>
                                            <SelectItem value="pending">{t("pendingFees") || 'Pending'}</SelectItem>
                                            <SelectItem value="overdue">{t("overdueFees") || 'Overdue'}</SelectItem>
                                            <SelectItem value="cancelled">{t("cancelled") || 'Cancelled'}</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-xs font-medium text-muted-foreground">
                                        {dir === 'rtl' ? 'من تاريخ' : 'From Date'}
                                    </Label>
                    <input
                        type="date"
                        value={filterDateFrom}
                        onChange={(e) => setFilterDateFrom(e.target.value)}
                        className="flex h-9 w-40 rounded-md border border-input bg-background px-3 py-1 text-sm"
                    />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground">
                        {dir === 'rtl' ? 'إلى تاريخ' : 'To Date'}
                    </Label>
                    <input
                        type="date"
                        value={filterDateTo}
                        onChange={(e) => setFilterDateTo(e.target.value)}
                        className="flex h-9 w-40 rounded-md border border-input bg-background px-3 py-1 text-sm"
                    />
                </div>
                {hasActiveFilters && (
                    <Button variant="ghost" size="sm" onClick={clearFilters} className="h-9 gap-1">
                        <X className="w-4 h-4" />
                        {dir === 'rtl' ? 'مسح الفلاتر' : 'Clear Filters'}
                    </Button>
                )}
                <Button variant="outline" size="sm" onClick={() => fetchApprovals(1)} className="h-9 gap-1">
                    <Filter className="w-4 h-4" />
                    {dir === 'rtl' ? 'تصفية' : 'Filter'}
                </Button>
            </div>

            {/* Tabs */}
            <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v); setCurrentPage(1) }}>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <TabsList className="bg-secondary/30 p-1 rounded-xl">
                        <TabsTrigger value="pending" className="rounded-lg gap-2">
                            <Clock className="w-4 h-4" />
                            {t("pendingApprovals") || "Pending"}
                            {pendingCount > 0 && (
                                <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-[10px]">
                                    {pendingCount}
                                </Badge>
                            )}
                        </TabsTrigger>
                        <TabsTrigger value="processed" className="rounded-lg gap-2">
                            <CheckCircle2 className="w-4 h-4" />
                            {t("processed") || "Processed"}
                        </TabsTrigger>
                    </TabsList>

                    <div className="relative w-full sm:w-64">
                        <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder={t("searchApprovals") || "Search by student name..."}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="ps-10"
                        />
                    </div>
                </div>

                <TabsContent value="pending" className="space-y-6 mt-6">
                    {renderApprovalsList()}
                </TabsContent>

                <TabsContent value="processed" className="space-y-6 mt-6">
                    {renderApprovalsList()}
                </TabsContent>
            </Tabs>

            {/* Approve Dialog */}
            <Dialog open={isApproveDialogOpen} onOpenChange={(open) => !open && setIsApproveDialogOpen(false)}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-emerald-600">
                            <CheckCircle2 className="w-5 h-5" />
                            {t("approvePayment") || "Approve Payment"}
                        </DialogTitle>
                        <DialogDescription>
                            {t("approvePaymentDesc") || "Confirm that you have verified the transfer and the payment is valid."}
                        </DialogDescription>
                    </DialogHeader>

                    {selectedApproval && (
                        <div className="space-y-4 py-2">
                            <div className="bg-muted/30 p-4 rounded-xl space-y-2">
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">{t("student")}:</span>
                                    <span className="font-semibold">{getStudentName(selectedApproval)}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">{t("amount")}:</span>
                                    <span className="font-bold text-lg">{(selectedApproval.amount - selectedApproval.paid_amount).toLocaleString()} {dir === 'rtl' ? 'ج.م' : 'LE'}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">{t("feeSummaryType")}:</span>
                                    <span className="font-medium capitalize">{selectedApproval.fee_type}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">{t("senderPhone") || "Sender Phone"}:</span>
                                    <span className="font-mono text-sm">{selectedApproval.sender_phone}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">{t("senderName") || "Sender Name"}:</span>
                                    <span className="font-medium">{selectedApproval.sender_name}</span>
                                </div>
                            </div>

                            <div className="bg-emerald-50 border border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-900/50 p-3 rounded-lg">
                                <p className="text-sm text-emerald-700 dark:text-emerald-300">
                                    {t("approveConfirmation") || "By approving, the payment will be recorded as complete and the student will gain access to any related products or courses."}
                                </p>
                            </div>
                        </div>
                    )}

                    <DialogFooter className="gap-2">
                        <Button variant="ghost" onClick={() => setIsApproveDialogOpen(false)} disabled={isProcessing}>
                            {t("cancel")}
                        </Button>
                        <Button
                            className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
                            disabled={isProcessing}
                            onClick={handleApprove}
                        >
                            {isProcessing ? (
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            ) : (
                                <CheckCircle2 className="w-4 h-4" />
                            )}
                            {t("confirmApproval") || "Confirm Approval"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Reject Dialog */}
            <Dialog open={isRejectDialogOpen} onOpenChange={(open) => {
                if (!open) {
                    setIsRejectDialogOpen(false)
                    setRejectionReason("")
                }
            }}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-destructive">
                            <XCircle className="w-5 h-5" />
                            {t("rejectPayment") || "Reject Payment"}
                        </DialogTitle>
                        <DialogDescription>
                            {t("rejectPaymentDesc") || "Provide a reason for rejecting this payment request."}
                        </DialogDescription>
                    </DialogHeader>

                    {selectedApproval && (
                        <div className="space-y-4 py-2">
                            <div className="bg-muted/30 p-4 rounded-xl space-y-2">
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">{t("student")}:</span>
                                    <span className="font-semibold">{getStudentName(selectedApproval)}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">{t("amount")}:</span>
                                    <span className="font-bold">{(selectedApproval.amount - selectedApproval.paid_amount).toLocaleString()} {dir === 'rtl' ? 'ج.م' : 'LE'}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">{t("senderPhone") || "Sender Phone"}:</span>
                                    <span className="font-mono text-sm">{selectedApproval.sender_phone}</span>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="rejection-reason" className="font-medium">
                                    {t("rejectionReason") || "Rejection Reason"} <span className="text-destructive">*</span>
                                </Label>
                                <Textarea
                                    id="rejection-reason"
                                    value={rejectionReason}
                                    onChange={(e) => setRejectionReason(e.target.value)}
                                    placeholder={t("rejectionReasonPlaceholder") || "e.g. Transfer amount does not match, screenshot is unclear..."}
                                    rows={3}
                                    className="border-destructive/30 focus-visible:ring-destructive"
                                />
                            </div>
                        </div>
                    )}

                    <DialogFooter className="gap-2">
                        <Button variant="ghost" onClick={() => { setIsRejectDialogOpen(false); setRejectionReason("") }} disabled={isProcessing}>
                            {t("cancel")}
                        </Button>
                        <Button
                            variant="destructive"
                            className="gap-2"
                            disabled={isProcessing || !rejectionReason.trim()}
                            onClick={handleReject}
                        >
                            {isProcessing ? (
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            ) : (
                                <XCircle className="w-4 h-4" />
                            )}
                            {t("confirmRejection") || "Confirm Rejection"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Screenshot Viewer Dialog */}
            <Dialog open={isImageViewerOpen} onOpenChange={(open) => !open && setIsImageViewerOpen(false)}>
                <DialogContent className="max-w-3xl">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <ImageIcon className="w-5 h-5" />
                            {t("transferScreenshot") || "Transfer Screenshot"}
                        </DialogTitle>
                        <DialogDescription>
                            {selectedApproval && `${getStudentName(selectedApproval)} — ${selectedApproval.sender_name} (${selectedApproval.sender_phone})`}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex items-center justify-center bg-muted/30 rounded-xl p-4 min-h-[300px]">
                        {selectedApproval?.screenshot_image ? (
                            <Image
                                src={selectedApproval.screenshot_image}
                                alt="Transfer screenshot"
                                width={600}
                                height={800}
                                className="max-w-full max-h-[70vh] object-contain rounded-lg"
                                unoptimized
                            />
                        ) : (
                            <div className="flex flex-col items-center gap-2 text-muted-foreground">
                                <ImageIcon className="w-12 h-12" />
                                <p>{t("noScreenshot") || "No screenshot available"}</p>
                            </div>
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    )

    function renderApprovalsList() {
        if (loading) {
            return (
                <div className="flex justify-center py-20">
                    <LoadingSpinner />
                </div>
            )
        }

        if (approvals.length === 0) {
            return (
                <Card className="border-dashed py-20 text-center">
                    <CardContent>
                        <ShieldCheck className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                        <h3 className="text-xl font-semibold">{activeTab === "pending" ? (t("noPendingApprovals") || "No pending approvals") : (t("noProcessedApprovals") || "No processed approvals")}</h3>
                        <p className="text-muted-foreground">
                            {activeTab === "pending"
                                ? (t("noPendingApprovalsDesc") || "When students submit manual payment requests, they will appear here.")
                                : (t("noProcessedApprovalsDesc") || "No approvals have been processed yet.")}
                        </p>
                    </CardContent>
                </Card>
            )
        }

        return (
            <div className="space-y-4">
                {approvals.map((approval) => {
                    const isPending = approval.status === 'pending_approval'
                    const remaining = approval.amount - approval.paid_amount
                    const methodLabel = getPaymentMethodLabel(approval.payment_method)
                    return (
                        <Card key={approval._id} className={cn(
                            "relative overflow-hidden border border-gray-300 dark:border-gray-600 shadow-none transition-all duration-300",
                            isPending
                                ? "bg-gradient-to-br from-amber-50/80 to-white dark:from-amber-950/10 dark:to-zinc-900/80 backdrop-blur-xl"
                                : "bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xl"
                        )}>
                            {/* Side accent bar */}
                            <div className={cn(
                                "absolute left-0 top-0 bottom-0 w-1.5",
                                isPending ? "bg-gradient-to-b from-amber-400 to-amber-600" : approval.status === 'paid' ? "bg-gradient-to-b from-emerald-400 to-emerald-600" : "bg-gradient-to-b from-gray-300 to-gray-400 dark:from-gray-600 dark:to-gray-700"
                            )} />

                            <CardContent className="p-0">
                                {/* Top section */}
                                <div className="p-5 pb-3">
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className={cn(
                                                "w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm",
                                                isPending
                                                    ? "bg-gradient-to-br from-amber-100 to-amber-200 dark:from-amber-900/30 dark:to-amber-800/30"
                                                    : approval.status === 'paid'
                                                        ? "bg-gradient-to-br from-emerald-100 to-emerald-200 dark:from-emerald-900/30 dark:to-emerald-800/30"
                                                        : "bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700"
                                            )}>
                                                <User className={cn(
                                                    "w-5 h-5",
                                                    isPending ? "text-amber-600 dark:text-amber-400" : approval.status === 'paid' ? "text-emerald-600 dark:text-emerald-400" : "text-gray-500 dark:text-gray-400"
                                                )} />
                                            </div>
                                            <div className="min-w-0">
                                                <h3 className="font-bold text-base flex items-center gap-2">
                                                    {getStudentName(approval)}
                                                    {approval.student_code && (
                                                        <span className="text-xs font-mono bg-muted/30 px-1.5 py-0.5 rounded-md" style={{ color: theme === 'dark' ? '#f3f4f6' : '#64748b' }}>
                                                            #{approval.student_code}
                                                        </span>
                                                    )}
                                                </h3>
                                                <p className="text-xs flex items-center gap-1.5 mt-0.5" style={{ color: theme === 'dark' ? '#f3f4f6' : '#475569' }}>
                                                    <span className="capitalize font-medium">{approval.fee_type.replace(/_/g, ' ')}</span>
                                                    {approval.academic_year && <><span className="opacity-30">•</span><span>{approval.academic_year}</span></>}
                                                    {approval.term && <><span className="opacity-30">•</span><span className="capitalize">{approval.term}</span></>}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                                            {getFeeStatusBadge(approval.status, approval.amount, approval.paid_amount)}
                                            {getStatusBadge(approval.status)}
                                        </div>
                                    </div>
                                </div>

                                {/* Divider */}
                                <div className="border-t border-dashed border-border/50 mx-5" />

                                {/* Info grid */}
                                <div className="p-5 pt-4">
                                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                                        <div className="bg-gradient-to-br from-emerald-50/50 to-transparent dark:from-emerald-950/10 dark:to-transparent p-3 rounded-xl border border-emerald-100/50 dark:border-emerald-900/20">
                                            <p className="text-[10px] uppercase tracking-wider font-bold mb-1" style={{ color: theme === 'dark' ? '#f3f4f6' : '#047857' }}>{t("amount")}</p>
                                            <p className="text-lg font-extrabold" style={{ color: theme === 'dark' ? '#ffffff' : '#065f46' }}>{remaining.toLocaleString()} <span className="text-xs font-medium">{dir === 'rtl' ? 'ج.م' : 'LE'}</span></p>
                                        </div>
                                        <div className="bg-gradient-to-br from-violet-50/50 to-transparent dark:from-violet-950/10 dark:to-transparent p-3 rounded-xl border border-violet-100/50 dark:border-violet-900/20">
                                            <p className="text-[10px] uppercase tracking-wider font-bold mb-1" style={{ color: theme === 'dark' ? '#f3f4f6' : '#6d28d9' }}>{t("dueDate") || "Due"}</p>
                                            <p className="text-sm font-bold" style={{ color: theme === 'dark' ? '#ffffff' : '#5b21b6' }}>{format(new Date(approval.due_date), 'dd/MM/yyyy')}</p>
                                        </div>
                                        <div className="bg-gradient-to-br from-blue-50/50 to-transparent dark:from-blue-950/10 dark:to-transparent p-3 rounded-xl border border-blue-100/50 dark:border-blue-900/20">
                                            <p className="text-[10px] uppercase tracking-wider font-bold mb-1 flex items-center gap-1" style={{ color: theme === 'dark' ? '#f3f4f6' : '#1d4ed8' }}>
                                                <Phone className="w-3 h-3" /> {t("senderPhone") || "Phone"}
                                            </p>
                                            <p className="text-sm font-mono font-bold" style={{ color: theme === 'dark' ? '#ffffff' : '#1e40af' }} dir="ltr">{approval.sender_phone}</p>
                                        </div>
                                        <div className="bg-gradient-to-br from-orange-50/50 to-transparent dark:from-orange-950/10 dark:to-transparent p-3 rounded-xl border border-orange-100/50 dark:border-orange-900/20">
                                            <p className="text-[10px] uppercase tracking-wider font-bold mb-1 flex items-center gap-1" style={{ color: theme === 'dark' ? '#f3f4f6' : '#c2410c' }}>
                                                <Smartphone className="w-3 h-3" /> {t("senderName") || "Sender"}
                                            </p>
                                            <p className="text-sm font-bold truncate" style={{ color: theme === 'dark' ? '#ffffff' : '#9a3412' }}>{approval.sender_name}</p>
                                        </div>
                                        <div className="bg-gradient-to-br from-gray-50/50 to-transparent dark:from-gray-800/30 dark:to-transparent p-3 rounded-xl border border-gray-100/50 dark:border-gray-700/30 col-span-2 md:col-span-1">
                                            <p className="text-[10px] uppercase tracking-wider font-bold mb-1" style={{ color: theme === 'dark' ? '#f3f4f6' : '#475569' }}>{t("paymentMethod")}</p>
                                            <div className="flex items-center gap-1.5">
                                                {getPaymentMethodIcon(approval.payment_method)}
                                                <span className="text-sm font-bold" style={{ color: theme === 'dark' ? '#ffffff' : '#1e293b' }}>{methodLabel}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {approval.description && (
                                        <p className="text-xs mt-3 flex items-center gap-1.5 bg-muted/20 px-3 py-2 rounded-lg" style={{ color: theme === 'dark' ? '#f3f4f6' : '#475569' }}>
                                            <span className="font-medium" style={{ color: theme === 'dark' ? '#ffffff' : '#334155' }}>{t("notes") || "Notes"}:</span>
                                            {approval.description}
                                        </p>
                                    )}

                                    {approval.rejection_reason && (
                                        <div className="mt-3 flex items-start gap-2 bg-red-50/80 dark:bg-red-950/20 border border-red-200/50 dark:border-red-900/30 p-3 rounded-xl">
                                            <div className="w-6 h-6 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center shrink-0">
                                                <AlertCircle className="w-3.5 h-3.5 text-red-500" />
                                            </div>
                                            <div>
                                                <p className="text-xs font-bold text-red-600 dark:text-red-400 uppercase tracking-wider">{t("rejectionReason") || "Rejection Reason"}</p>
                                                <p className="text-sm text-red-700 dark:text-red-300 mt-0.5">{approval.rejection_reason}</p>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Bottom bar */}
                                <div className="flex items-center justify-between px-5 py-3 bg-muted/10 dark:bg-zinc-900/50 border-t border-border/30">
                                    <div className="flex items-center gap-2 text-[10px]" style={{ color: theme === 'dark' ? '#f3f4f6' : '#64748b' }}>
                                        <Receipt className="w-3 h-3" style={{ color: theme === 'dark' ? '#f3f4f6' : '#64748b' }} />
                                        <span>{t("created") || "Created"} {format(new Date(approval.createdAt), 'dd MMM yyyy HH:mm')}</span>
                                        {approval.updatedAt !== approval.createdAt && (
                                            <><span className="opacity-30">•</span><span>{t("updated") || "Updated"} {format(new Date(approval.updatedAt), 'dd MMM HH:mm')}</span></>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {isPending && (
                                            <>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-8 px-3 text-xs gap-1.5 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/20 hover:text-amber-700 dark:hover:text-amber-300"
                                                    onClick={() => {
                                                        setSelectedApproval(approval)
                                                        setIsImageViewerOpen(true)
                                                    }}
                                                >
                                                    <ImageIcon className="w-3.5 h-3.5" />
                                                    {t("viewScreenshot") || "Screenshot"}
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    className="h-8 px-4 text-xs gap-1.5 rounded-lg bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white shadow-sm shadow-emerald-500/20"
                                                    onClick={() => openApproveDialog(approval)}
                                                >
                                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                                    {t("approve") || "Approve"}
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="h-8 px-4 text-xs gap-1.5 rounded-lg border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/20 hover:text-red-700"
                                                    onClick={() => openRejectDialog(approval)}
                                                >
                                                    <XCircle className="w-3.5 h-3.5" />
                                                    {t("reject") || "Reject"}
                                                </Button>
                                            </>
                                        )}
                                        {!isPending && approval.screenshot_image && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="h-8 px-3 text-xs gap-1.5 rounded-lg"
                                                onClick={() => {
                                                    setSelectedApproval(approval)
                                                    setIsImageViewerOpen(true)
                                                }}
                                            >
                                                <ImageIcon className="w-3.5 h-3.5" />
                                                {t("viewScreenshot") || "Screenshot"}
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    )
                })}

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-between pt-4">
                        <p className="text-sm text-muted-foreground">
                            {t("pageOf").replace('{current}', currentPage.toString()).replace('{total}', totalPages.toString())}
                        </p>
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => fetchApprovals(currentPage - 1)}
                                disabled={currentPage <= 1}
                            >
                                <ChevronLeft className="h-4 w-4 me-1" />
                                {t("previousPage")}
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => fetchApprovals(currentPage + 1)}
                                disabled={currentPage >= totalPages}
                            >
                                {t("nextPage")}
                                <ChevronRight className="h-4 w-4 ms-1" />
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        )
    }
}
