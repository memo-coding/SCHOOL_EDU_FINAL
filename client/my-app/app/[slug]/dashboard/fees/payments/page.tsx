"use client"

import { useState, useEffect, useCallback } from "react"
import { useLanguage } from "@/context/LanguageContext"
import api from "@/lib/axios"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    Search, Receipt, ArrowLeft, Wallet, TrendingDown,
    CreditCard, Smartphone, Building2, Landmark,
    ChevronLeft, ChevronRight
} from "lucide-react"
import { format } from "date-fns"
import { LoadingSpinner } from "@/components/shared"
import { useRouter } from "next/navigation"

interface PaymentRecord {
    _id: string
    fee_id: string
    fee_type: string
    fee_amount: number
    due_date: string
    status: string
    payment_amount: number
    payment_date: string
    payment_method: string
    transaction_id?: string
    payment_notes?: string
    sender_phone?: string
    sender_name?: string
    student_name: string
    student_code: string
}

const PAYMENT_METHODS = ['all', 'cash', 'bank_transfer', 'vodafone_cash', 'manual_transfer', 'mobile_wallet', 'fawry', 'paymob_card'] as const
const STATUSES = ['all', 'paid', 'pending_approval', 'overdue', 'partial'] as const

export default function PaymentsPage() {
    const { t, dir } = useLanguage()
    const router = useRouter()
    const [records, setRecords] = useState<PaymentRecord[]>([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState("")
    const [statusFilter, setStatusFilter] = useState("all")
    const [methodFilter, setMethodFilter] = useState("all")
    const [page, setPage] = useState(1)
    const [totalPages, setTotalPages] = useState(1)
    const [totalRecords, setTotalRecords] = useState(0)
    const limit = 20

    const fetchPayments = useCallback(async () => {
        try {
            setLoading(true)
            const params: any = { page, limit }
            if (search.trim()) params.search = search.trim()
            if (statusFilter !== 'all') params.status = statusFilter
            if (methodFilter !== 'all') params.payment_method = methodFilter

            const res = await api.get('/fees/payments-history', { params })
            if (res.data.success) {
                setRecords(res.data.data.records)
                setTotalPages(res.data.data.pagination.total_pages)
                setTotalRecords(res.data.data.pagination.total_records)
            }
        } catch (error) {
            console.error("Failed to fetch payment history", error)
        } finally {
            setLoading(false)
        }
    }, [page, search, statusFilter, methodFilter])

    useEffect(() => {
        fetchPayments()
    }, [fetchPayments])

    const getPaymentIcon = (method: string) => {
        switch (method) {
            case 'cash': return <Wallet className="w-3.5 h-3.5 text-green-600" />
            case 'bank_transfer': return <Building2 className="w-3.5 h-3.5 text-blue-600" />
            case 'vodafone_cash': return <Smartphone className="w-3.5 h-3.5 text-red-600" />
            case 'mobile_wallet': return <Smartphone className="w-3.5 h-3.5 text-orange-600" />
            case 'fawry': return <Landmark className="w-3.5 h-3.5 text-orange-600" />
            case 'paymob_card': return <CreditCard className="w-3.5 h-3.5 text-blue-600" />
            default: return <CreditCard className="w-3.5 h-3.5" />
        }
    }

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'paid': return <Badge className="bg-green-500/10 text-green-600 border-green-500/20">{t("completed")}</Badge>
            case 'pending_approval': return <Badge className="bg-orange-500/10 text-orange-600 border-orange-500/20">{t("pendingApproval")}</Badge>
            case 'pending': return <Badge className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20">{t("pendingFees")}</Badge>
            case 'overdue': return <Badge className="bg-red-500/10 text-red-600 border-red-500/20">{t("overdueFees")}</Badge>
            case 'partial': return <Badge className="bg-blue-500/10 text-blue-600 border-blue-500/20">{t("partialFees")}</Badge>
            default: return <Badge variant="outline">{status}</Badge>
        }
    }

    const handleSearch = (val: string) => {
        setSearch(val)
        setPage(1)
    }

    return (
        <div className="p-4 md:p-8 space-y-6" dir={dir}>
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <Button variant="ghost" className="mb-2" onClick={() => router.back()}>
                        <ArrowLeft className="h-4 w-4 me-2" />
                        {t("back")}
                    </Button>
                    <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
                        <Receipt className="h-8 w-8 text-primary" />
                        {dir === 'rtl' ? "سجل المدفوعات" : "Payment Ledger"}
                    </h1>
                    <CardDescription>
                        {dir === 'rtl' ? "سجل شامل لجميع المدفوعات والرسوم الدراسية" : "Comprehensive record of all fee payments"}
                    </CardDescription>
                </div>
            </div>

            {/* Filters */}
            <Card className="border shadow-sm">
                <CardContent className="p-4">
                    <div className="flex flex-col md:flex-row gap-4">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder={dir === 'rtl' ? "بحث باسم الطالب أو الكود..." : "Search by student name or code..."}
                                className="pl-9"
                                value={search}
                                onChange={(e) => handleSearch(e.target.value)}
                            />
                        </div>
                        <Select value={statusFilter} onValueChange={v => { setStatusFilter(v); setPage(1) }}>
                            <SelectTrigger className="w-full md:w-[150px]">
                                <SelectValue placeholder={t("status")} />
                            </SelectTrigger>
                            <SelectContent>
                                {STATUSES.map(s => (
                                    <SelectItem key={s} value={s}>
                                        {s === 'all' ? (dir === 'rtl' ? 'كل الحالات' : 'All Status') : t(s)}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Select value={methodFilter} onValueChange={v => { setMethodFilter(v); setPage(1) }}>
                            <SelectTrigger className="w-full md:w-[180px]">
                                <SelectValue placeholder={t("paymentMethod")} />
                            </SelectTrigger>
                            <SelectContent>
                                {PAYMENT_METHODS.map(m => (
                                    <SelectItem key={m} value={m}>
                                        {m === 'all' ? (dir === 'rtl' ? 'كل الطرق' : 'All Methods') : t(m)}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </CardContent>
            </Card>

            {/* Table */}
            <Card className="border shadow-sm overflow-hidden">
                <CardHeader className="bg-muted/30 border-b py-4">
                    <CardTitle className="text-lg font-bold flex items-center gap-2 text-base">
                        <Receipt className="w-5 h-5 text-primary" />
                        {dir === 'rtl' ? "المدفوعات" : "Payments"}
                        <Badge variant="secondary" className="ml-2 text-xs">{totalRecords}</Badge>
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    {loading ? (
                        <div className="flex justify-center py-16"><LoadingSpinner /></div>
                    ) : records.length === 0 ? (
                        <div className="text-center py-16 text-muted-foreground">
                            <Wallet className="w-12 h-12 mx-auto opacity-20 mb-3" />
                            <p className="font-medium">{dir === 'rtl' ? 'لا توجد مدفوعات' : 'No payments found'}</p>
                        </div>
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>{dir === 'rtl' ? 'التاريخ' : 'Date'}</TableHead>
                                            <TableHead>{dir === 'rtl' ? 'الطالب' : 'Student'}</TableHead>
                                            <TableHead>{dir === 'rtl' ? 'نوع الرسوم' : 'Fee Type'}</TableHead>
                                            <TableHead className="text-right">{dir === 'rtl' ? 'المبلغ' : 'Amount'}</TableHead>
                                            <TableHead>{dir === 'rtl' ? 'طريقة الدفع' : 'Method'}</TableHead>
                                            <TableHead>{dir === 'rtl' ? 'المرجع' : 'Reference'}</TableHead>
                                            <TableHead>{dir === 'rtl' ? 'الحالة' : 'Status'}</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {records.map((rec) => (
                                            <TableRow key={rec._id} className="hover:bg-muted/30">
                                                <TableCell className="whitespace-nowrap">
                                                    <span className="text-sm font-medium">
                                                        {rec.payment_date ? format(new Date(rec.payment_date), 'dd/MM/yyyy HH:mm') : '-'}
                                                    </span>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex flex-col">
                                                        <span className="font-semibold text-sm">{rec.student_name || '---'}</span>
                                                        {rec.student_code && (
                                                            <span className="text-[10px] text-muted-foreground font-mono">{rec.student_code}</span>
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="capitalize">{rec.fee_type?.replace(/_/g, ' ')}</TableCell>
                                                <TableCell className="text-right">
                                                    <span className="font-bold">LE {rec.payment_amount?.toLocaleString() || '0'}</span>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-1.5">
                                                        {getPaymentIcon(rec.payment_method)}
                                                        <span className="text-xs capitalize">{rec.payment_method?.replace(/_/g, ' ')}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <span className="font-mono text-[10px] bg-muted px-1.5 py-0.5 rounded">
                                                        {rec.transaction_id || rec._id.slice(-6)}
                                                    </span>
                                                </TableCell>
                                                <TableCell>{getStatusBadge(rec.status)}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>

                            {/* Pagination */}
                            {totalPages > 1 && (
                                <div className="flex items-center justify-between p-4 border-t">
                                    <span className="text-xs text-muted-foreground">
                                        {dir === 'rtl' ? 'صفحة' : 'Page'} {page} {dir === 'rtl' ? 'من' : 'of'} {totalPages}
                                    </span>
                                    <div className="flex gap-2">
                                        <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
                                            <ChevronLeft className="h-4 w-4" />
                                        </Button>
                                        <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
                                            <ChevronRight className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
