"use client"

import { useState, useEffect, useCallback } from "react"
import { useLanguage } from "@/context/LanguageContext"
import { useParams } from "next/navigation"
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
    Wallet,
    Play,
    Square,
    Plus,
    History,
    AlertCircle,
    CheckCircle2,
    Banknote,
    Receipt,
    ArrowUpRight,
    ArrowDownRight,
    Edit,
    Trash2,
    ShoppingCart,
    Package,
    ChevronLeft,
    ChevronRight,
    Printer,
    Landmark,
    Smartphone
} from "lucide-react"
import { toast } from "sonner"
import { format } from "date-fns"
import { LoadingSpinner } from "@/components/shared"
import { cn } from "@/lib/utils"
import Link from "next/link"
import { useSelector } from "react-redux"
import { RootState } from "@/store"

interface Sale {
    _id: string
    product_id?: string
    product_name: string
    quantity: number
    unit_price: number
    total_price: number
    payment_method: string
    time: string
    notes?: string
}

interface ProductItem {
    _id: string
    name: string
    name_ar?: string
    price: number
    category: string
    stock: number
    is_active: boolean
}

interface Shift {
    _id: string
    employee_id: {
        _id: string
        username: string
        personal_info: {
            first_name: string
            last_name: string
        }
    }
    start_time: string
    end_time?: string
    initial_cash: number
    cash_collected: number
    bank_transfer_collected: number
    mobile_wallet_collected: number
    expenses: Array<{
        _id: string
        description: string
        amount: number
        time: string
        category?: string
    }>
    sales: Sale[]
    total_sales: number
    expected_cash?: number
    actual_cash?: number
    difference?: number
    status: 'OPEN' | 'CLOSED'
    notes?: string
}

export default function FinancePage() {
    const { t, dir } = useLanguage()
    const { slug } = useParams()
    const { user } = useSelector((state: RootState) => state.auth)
    const [currentShift, setCurrentShift] = useState<Shift | null>(null)
    const [loading, setLoading] = useState(true)
    const [isStarting, setIsStarting] = useState(false)
    const [isEnding, setIsEnding] = useState(false)
    const [isRecording, setIsRecording] = useState(false)
    const [isUpdating, setIsUpdating] = useState(false)
    const [isDeleting, setIsDeleting] = useState(new Set<string>())
    const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false)
    const [isStartModalOpen, setIsStartModalOpen] = useState(false)
    const [isEndModalOpen, setIsEndModalOpen] = useState(false)
    const [expensePage, setExpensePage] = useState(1)
    const EXPENSES_PER_PAGE = 5;

    // Form states
    const [initialCash, setInitialCash] = useState("0")
    const [expenseDesc, setExpenseDesc] = useState("")
    const [expenseAmount, setExpenseAmount] = useState("")
    const [actualCash, setActualCash] = useState("")
    const [endNotes, setEndNotes] = useState("")
    const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null)
    const [expenseCategory, setExpenseCategory] = useState("other")

    // Sell state
    const [isSellModalOpen, setIsSellModalOpen] = useState(false)
    const [availableProducts, setAvailableProducts] = useState<ProductItem[]>([])
    const [selectedProductId, setSelectedProductId] = useState("")
    const [sellQuantity, setSellQuantity] = useState("1")
    const [sellPaymentMethod, setSellPaymentMethod] = useState("cash")
    const [sellNotes, setSellNotes] = useState("")
    const [isSelling, setIsSelling] = useState(false)
    const [salesPage, setSalesPage] = useState(1)
    const SALES_PER_PAGE = 5

    const categories = ["utilities", "supplies", "maintenance", "salaries", "other"]

    const fetchCurrentShift = useCallback(async () => {
        try {
            setLoading(true)
            const res = await api.get('/finance/shifts/current')
            if (res.data.success) {
                setCurrentShift(res.data.data)
            }
        } catch (error: any) {
            toast.error("Failed to fetch current shift")
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        fetchCurrentShift()
    }, [fetchCurrentShift])

    const totalExpenses = currentShift?.expenses.reduce((sum, e) => sum + e.amount, 0) || 0
    const totalSales = currentShift?.total_sales || 0
    const cashSales = currentShift?.sales?.filter(s => s.payment_method === 'cash').reduce((sum, s) => sum + s.total_price, 0) || 0
    const expectedCash = (currentShift?.initial_cash || 0) + (currentShift?.cash_collected || 0) + cashSales - totalExpenses

    // Sales pagination
    const totalSalesPages = Math.ceil((currentShift?.sales?.length || 0) / SALES_PER_PAGE)
    const paginatedSales = (currentShift?.sales || []).slice(
        (salesPage - 1) * SALES_PER_PAGE,
        salesPage * SALES_PER_PAGE
    )

    const fetchProducts = useCallback(async () => {
        try {
            const res = await api.get('/products')
            if (res.data.success) setAvailableProducts(res.data.data)
        } catch { /* ignore */ }
    }, [])

    // Pagination Logic
    const totalExpensePages = Math.ceil((currentShift?.expenses.length || 0) / EXPENSES_PER_PAGE)
    const paginatedExpenses = (currentShift?.expenses || []).slice(
        (expensePage - 1) * EXPENSES_PER_PAGE,
        expensePage * EXPENSES_PER_PAGE
    )

    useEffect(() => {
        if (expensePage > totalExpensePages && totalExpensePages > 0) {
            setExpensePage(totalExpensePages)
        }
    }, [currentShift?.expenses.length, totalExpensePages, expensePage])

    const handleStartShift = async () => {
        try {
            setIsStarting(true)
            const res = await api.post('/finance/shifts/start', {})
            if (res.data.success) {
                toast.success(t("shiftStartedSuccessfully") || "Shift started successfully")
                setCurrentShift(res.data.data)
                setIsStartModalOpen(false)
                setInitialCash("0")
            }
        } catch (error) {
            toast.error("Failed to start shift")
        } finally {
            setIsStarting(false)
        }
    }

    const handleRecordExpense = async () => {
        if (!expenseDesc || !expenseAmount) return
        try {
            setIsRecording(true)
            const res = await api.post('/finance/expenses', {
                description: expenseDesc,
                amount: parseFloat(expenseAmount),
                category: expenseCategory
            })
            if (res.data.success) {
                toast.success(t("expenseRecorded") || "Expense recorded")
                setCurrentShift(res.data.data)
                setIsExpenseModalOpen(false)
                setExpenseDesc("")
                setExpenseAmount("")
                setExpenseCategory("other")
            }
        } catch (error) {
            toast.error("Failed to record expense")
        } finally {
            setIsRecording(false)
        }
    }

    const handleUpdateExpense = async () => {
        if (!editingExpenseId || !expenseDesc || !expenseAmount) return
        try {
            setIsUpdating(true)
            const res = await api.put(`/finance/expenses/${editingExpenseId}`, {
                description: expenseDesc,
                amount: parseFloat(expenseAmount),
                category: expenseCategory
            })
            if (res.data.success) {
                toast.success(t("expenseUpdated"))
                setCurrentShift(res.data.data)
                setIsExpenseModalOpen(false)
                setEditingExpenseId(null)
                setExpenseDesc("")
                setExpenseAmount("")
                setExpenseCategory("other")
            }
        } catch (error) {
            toast.error("Failed to update expense")
        } finally {
            setIsUpdating(false)
        }
    }

    const handleDeleteExpense = async (id: string) => {
        if (!window.confirm(t("confirmDeleteExpense"))) return
        setIsDeleting(prev => new Set(prev).add(id))
        try {
            const res = await api.delete(`/finance/expenses/${id}`)
            if (res.data.success) {
                toast.success(t("expenseDeleted"))
                setCurrentShift(res.data.data)
            }
        } catch (error) {
            toast.error("Failed to delete expense")
        } finally {
            setIsDeleting(prev => {
                const next = new Set(prev)
                next.delete(id)
                return next
            })
        }
    }

    const openEditModal = (expense: any) => {
        setEditingExpenseId(expense._id)
        setExpenseDesc(expense.description)
        setExpenseAmount(expense.amount.toString())
        setExpenseCategory(expense.category || "other")
        setIsExpenseModalOpen(true)
    }

    const handleSellProduct = async () => {
        if (!selectedProductId || !sellQuantity) return
        try {
            setIsSelling(true)
            const res = await api.post('/finance/sales', {
                product_id: selectedProductId,
                quantity: parseInt(sellQuantity),
                payment_method: sellPaymentMethod,
                notes: sellNotes || undefined
            })
            if (res.data.success) {
                toast.success(t("saleRecorded"))
                setCurrentShift(res.data.data)
                setIsSellModalOpen(false)
                setSelectedProductId("")
                setSellQuantity("1")
                setSellPaymentMethod("cash")
                setSellNotes("")
                fetchProducts() // refresh stock
            }
        } catch (error: any) {
            toast.error(error.response?.data?.message || t("operationFailed"))
        } finally {
            setIsSelling(false)
        }
    }

    const openSellModal = () => {
        fetchProducts()
        setIsSellModalOpen(true)
    }

    const handleEndShift = async () => {
        try {
            setIsEnding(true)
            const res = await api.post('/finance/shifts/end', {
                actual_cash: parseFloat(actualCash) || 0,
                notes: endNotes
            })
            if (res.data.success) {
                toast.success(t("shiftEndedSuccessfully") || "Shift ended successfully")
                setCurrentShift(null)
                setIsEndModalOpen(false)
                setActualCash("")
                setEndNotes("")
            }
        } catch (error) {
            toast.error("Failed to end shift")
        } finally {
            setIsEnding(false)
        }
    }

    const handlePrintSummary = () => {
        if (!currentShift) return;

        const printWindow = window.open('', '_blank');
        if (!printWindow) return;

        const isRtl = dir === 'rtl';
        const title = t('shiftSummary') || "Shift Summary";
        const employee = `${currentShift.employee_id.personal_info.first_name} ${currentShift.employee_id.personal_info.last_name}`;

        const html = `
            <html>
                <head>
                    <title>${title}</title>
                    <style>
                        body { font-family: sans-serif; padding: 40px; direction: ${dir}; }
                        .header { text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 30px; }
                        .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px; }
                        .section-title { font-size: 1.2rem; font-weight: bold; margin-top: 30px; border-bottom: 1px solid #ddd; padding-bottom: 5px; }
                        table { width: 100%; border-collapse: collapse; margin-top: 15px; }
                        th, td { border: 1px solid #ddd; padding: 10px; text-align: ${isRtl ? 'right' : 'left'}; }
                        th { background-color: #f5f5f5; }
                        .total-row { font-weight: bold; background-color: #f9f9f9; }
                        .badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 0.8rem; border: 1px solid #ccc; }
                        @media print { .no-print { display: none; } }
                    </style>
                </head>
                <body>
                    <div class="header">
                        <h1>${title}</h1>
                        <p>${format(new Date(), 'yyyy/MM/dd HH:mm')}</p>
                    </div>

                    <div class="meta-grid">
                        <div>
                            <strong>${t('employee') || "Employee"}:</strong> ${employee}<br>
                            <strong>${t('startTime') || "Start Time"}:</strong> ${format(new Date(currentShift.start_time), 'HH:mm')}
                        </div>
                        <div>
                            <strong>${t('status') || "Status"}:</strong> ${t(currentShift.status.toLowerCase()) || currentShift.status}
                        </div>
                    </div>

                    <div class="section-title">${t('financialTotals') || "Financial Totals"}</div>
                    <table>
                        <tr><td>${t('initialCash')}</td><td>LE ${currentShift.initial_cash.toLocaleString()}</td></tr>
                        <tr><td>${t('cashCollected')}</td><td>LE ${currentShift.cash_collected.toLocaleString()}</td></tr>
                        <tr><td>${t('bankTransferCollected')}</td><td>LE ${(currentShift.bank_transfer_collected || 0).toLocaleString()}</td></tr>
                        <tr><td>${t('mobileWalletCollected')}</td><td>LE ${(currentShift.mobile_wallet_collected || 0).toLocaleString()}</td></tr>
                        <tr><td>${t('totalExpenses')}</td><td>LE ${totalExpenses.toLocaleString()}</td></tr>
                        <tr class="total-row"><td>${t('expectedCash')}</td><td>LE ${expectedCash.toLocaleString()}</td></tr>
                    </table>

                    <div class="section-title">${t('recordedExpenses')}</div>
                    <table>
                        <thead>
                            <tr>
                                <th>${t('description')}</th>
                                <th>${t('category')}</th>
                                <th>${t('amount')}</th>
                                <th>${t('time')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${currentShift.expenses.map(exp => `
                                <tr>
                                    <td>${exp.description}</td>
                                    <td><span class="badge">${t(exp.category ?? '') || exp.category}</span></td>
                                    <td>LE ${exp.amount.toLocaleString()}</td>
                                    <td>${format(new Date(exp.time), 'HH:mm')}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                    
                    <div class="no-print" style="margin-top: 50px; text-align: center;">
                        <button onclick="window.print()" style="padding: 10px 25px; cursor: pointer;">Print</button>
                    </div>

                    <script>
                        window.onload = () => {
                            // Delay slightly for any rendering/font loading
                            setTimeout(() => { 
                                // window.print(); 
                            }, 500);
                        };
                    </script>
                </body>
            </html>
        `;

        printWindow.document.write(html);
        printWindow.document.close();
    }

    if (loading) return <div className="flex items-center justify-center min-h-[60vh]"><LoadingSpinner /></div>

    return (
        <div className="p-4 md:p-8 space-y-8" dir={dir}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">{t('financeManagement') || "Finance Management"}</h1>
                    <p className="text-muted-foreground">{t('financeManagementDesc') || "Manage daily shifts and expenses"}</p>
                </div>
                <div className="flex items-center gap-2">
                    {(user?.role === 'super_admin' || user?.role === 'teacher') && (
                        <Link href={`/${slug}/dashboard/finance/products`}>
                            <Button variant="outline" className="gap-2">
                                <Package className="h-4 w-4" />
                                {t('products')}
                            </Button>
                        </Link>
                    )}
                    {user?.role === 'super_admin' && (
                        <Link href={`/${slug}/dashboard/finance/flagged`}>
                            <Button variant="outline" className="gap-2 border-destructive/50 text-destructive hover:bg-destructive/5">
                                <AlertCircle className="h-4 w-4" />
                                {t('flaggedShifts') || "Flagged Shifts"}
                            </Button>
                        </Link>
                    )}
                    {currentShift && (
                        <Button
                            variant="outline"
                            onClick={handlePrintSummary}
                            className="gap-2"
                        >
                            <Printer className="h-4 w-4" />
                            {t("printSummary") || "Print Summary"}
                        </Button>
                    )}
                    {user?.role === 'super_admin' && (
                        <Link href={`/${slug}/dashboard/finance/history`}>
                            <Button variant="outline" className="gap-2">
                                <History className="h-4 w-4" />
                                {t('shiftHistory')}
                            </Button>
                        </Link>
                    )}
                    {currentShift && (
                        <div className="flex items-center gap-2">
                            <Button
                                variant="default"
                                onClick={openSellModal}
                                className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
                            >
                                <ShoppingCart className="h-4 w-4" />
                                {t("sellProduct")}
                            </Button>
                            <Button
                                variant="outline"
                                onClick={() => setIsExpenseModalOpen(true)}
                                className="gap-2"
                            >
                                <Plus className="h-4 w-4" />
                                {t("recordExpense")}
                            </Button>
                            <Button
                                variant="destructive"
                                onClick={() => setIsEndModalOpen(true)}
                                className="gap-2"
                            >
                                <Square className="h-4 w-4" />
                                {t("endShift")}
                            </Button>
                        </div>
                    )}
                </div>
            </div>

            {!currentShift ? (
                <Card className="border-dashed py-20 text-center">
                    <CardContent>
                        <Wallet className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                        <h3 className="text-xl font-semibold">{t("noOpenShift")}</h3>
                        <p className="text-muted-foreground max-w-md mx-auto mt-2">
                            {t("startingAShiftEnablesYouToCollectPaymentsAndRecordDailyExpenses")}
                        </p>
                        <Button
                            variant="default"
                            className="mt-6"
                            onClick={() => setIsStartModalOpen(true)}
                        >
                            <Play className="h-4 w-4 me-2" />
                            {t("openANewShift") || t("startShift")}
                        </Button>
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        <Card className="bg-primary/5 border-primary/20">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">{t("shiftStatus")}</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="flex items-center gap-2">
                                    <Badge className="bg-green-500 text-white border-none">{t("open")}</Badge>
                                    <span className="text-xs text-muted-foreground">
                                        {t("since")} {format(new Date(currentShift.start_time), 'HH:mm')}
                                    </span>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground">{t("initialCash")}</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">LE {currentShift.initial_cash.toLocaleString()}</div>
                            </CardContent>
                        </Card>

                        <Card className="border-green-200 dark:border-green-900/50">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground flex justify-between">
                                    {t("cashCollected")}
                                    <ArrowUpRight className="w-4 h-4 text-green-500 dark:text-green-400" />
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-green-600 dark:text-green-400">LE {currentShift.cash_collected.toLocaleString()}</div>
                            </CardContent>
                        </Card>

                        <Card className="border-blue-200 dark:border-blue-900/50">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground flex justify-between">
                                    {t("bankTransferCollected")}
                                    <Landmark className="w-4 h-4 text-blue-500 dark:text-blue-400" />
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">LE {(currentShift.bank_transfer_collected || 0).toLocaleString()}</div>
                            </CardContent>
                        </Card>

                        <Card className="border-purple-200 dark:border-purple-900/50">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground flex justify-between">
                                    {t("mobileWalletCollected")}
                                    <Smartphone className="w-4 h-4 text-purple-500 dark:text-purple-400" />
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">LE {(currentShift.mobile_wallet_collected || 0).toLocaleString()}</div>
                            </CardContent>
                        </Card>

                        <Card className="border-emerald-200 dark:border-emerald-900/50">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground flex justify-between">
                                    {t("sales")}
                                    <ShoppingCart className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">LE {totalSales.toLocaleString()}</div>
                            </CardContent>
                        </Card>

                        <Card className="border-red-200 dark:border-red-900/50">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground flex justify-between">
                                    {t("expenses")}
                                    <ArrowDownRight className="w-4 h-4 text-red-500 dark:text-red-400" />
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-red-600">LE {totalExpenses.toLocaleString()}</div>
                            </CardContent>
                        </Card>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <Card className="lg:col-span-1 border-primary shadow-md bg-primary/5 h-fit">
                            <CardHeader>
                                <CardTitle className="text-sm font-medium text-primary">
                                    {t("expectedCash")}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-4xl font-extrabold text-primary">LE {expectedCash.toLocaleString()}</div>
                            </CardContent>
                            <CardFooter>
                                <p className="text-xs text-muted-foreground">
                                    {t("initialCash")} + {t("cashCollected")} + {t("cashSales")} - {t("expenses")}
                                </p>
                            </CardFooter>
                        </Card>

                        <Card className="lg:col-span-2">
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Receipt className="w-5 h-5 text-muted-foreground" />
                                    {t("recordedExpenses")}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {currentShift.expenses.length === 0 ? (
                                    <div className="text-center py-10">
                                        <p className="text-sm text-muted-foreground">{t("noExpensesRecordedYet")}</p>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        <div className="space-y-3">
                                            {paginatedExpenses.map((expense, idx) => (
                                                <div key={expense._id} className="flex justify-between items-center p-3 rounded-lg bg-muted/30 group">
                                                    <div className="flex-1 capitalize">
                                                        <div className="flex items-center gap-2">
                                                            <p className="font-medium">{expense.description}</p>
                                                            {(expense.category && (t(expense.category) || expense.category)) && (
                                                                <Badge variant="outline" className="text-[10px] py-0 h-4 bg-primary/5">
                                                                    {t(expense.category) || expense.category}
                                                                </Badge>
                                                            )}
                                                        </div>
                                                        <p className="text-xs text-muted-foreground">{format(new Date(expense.time), 'HH:mm')}</p>
                                                    </div>
                                                    <div className="flex items-center gap-4">
                                                        <span className="font-bold text-red-600">- LE {expense.amount.toLocaleString()}</span>
                                                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-8 w-8"
                                                                onClick={() => openEditModal(expense)}
                                                            >
                                                                <Edit className="h-4 w-4" />
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-8 w-8 text-destructive"
                                                                onClick={() => handleDeleteExpense(expense._id)}
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {totalExpensePages > 1 && (
                                            <div className="flex items-center justify-between pt-4 border-t border-muted/50 mt-4">
                                                <p className="text-xs text-muted-foreground">
                                                    Page {expensePage} of {totalExpensePages}
                                                </p>
                                                <div className="flex gap-2">
                                                    <Button
                                                        variant="outline"
                                                        size="icon"
                                                        className="h-8 w-8"
                                                        onClick={() => setExpensePage(prev => Math.max(1, prev - 1))}
                                                        disabled={expensePage === 1}
                                                    >
                                                        <ChevronLeft className="h-4 w-4" />
                                                    </Button>
                                                    <Button
                                                        variant="outline"
                                                        size="icon"
                                                        className="h-8 w-8"
                                                        onClick={() => setExpensePage(prev => Math.min(totalExpensePages, prev + 1))}
                                                        disabled={expensePage === totalExpensePages}
                                                    >
                                                        <ChevronRight className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                        {/* Sales Section */}
                        <Card className="lg:col-span-3">
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <ShoppingCart className="w-5 h-5 text-emerald-500" />
                                    {t("shiftSales")}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {(!currentShift.sales || currentShift.sales.length === 0) ? (
                                    <div className="text-center py-10">
                                        <p className="text-sm text-muted-foreground">{t("noSalesYet")}</p>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {paginatedSales.map((sale, idx) => (
                                            <div key={sale._id || idx} className="flex justify-between items-center p-3 rounded-lg bg-emerald-50/50 dark:bg-emerald-950/20">
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-2">
                                                        <p className="font-medium">{sale.product_name}</p>
                                                        <Badge variant="outline" className="text-[10px] py-0 h-4">
                                                            x{sale.quantity}
                                                        </Badge>
                                                        <Badge variant="outline" className="text-[10px] py-0 h-4 bg-primary/5">
                                                            {t(sale.payment_method) || sale.payment_method}
                                                        </Badge>
                                                    </div>
                                                    <p className="text-xs text-muted-foreground">
                                                        {new Date(sale.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                        {sale.notes && ` — ${sale.notes}`}
                                                    </p>
                                                </div>
                                                <span className="font-bold text-emerald-600">+ LE {sale.total_price.toLocaleString()}</span>
                                            </div>
                                        ))}

                                        {totalSalesPages > 1 && (
                                            <div className="flex items-center justify-between pt-4 border-t">
                                                <p className="text-xs text-muted-foreground">
                                                    {salesPage} / {totalSalesPages}
                                                </p>
                                                <div className="flex gap-2">
                                                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setSalesPage(p => Math.max(1, p - 1))} disabled={salesPage === 1}>
                                                        <ChevronLeft className="h-4 w-4" />
                                                    </Button>
                                                    <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setSalesPage(p => Math.min(totalSalesPages, p + 1))} disabled={salesPage === totalSalesPages}>
                                                        <ChevronRight className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            )}

            {/* Start Shift Dialog */}
            <Dialog open={isStartModalOpen} onOpenChange={setIsStartModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t("startShift")}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4 text-center">
                        <p className="text-muted-foreground">
                            {t("pressConfirmToStartShift") || "Press confirm to start your shift. Initial cash will be set to 0."}
                        </p>
                    </div>
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setIsStartModalOpen(false)} disabled={isStarting}>{t("cancel")}</Button>
                        <Button onClick={handleStartShift} loading={isStarting}>
                            {t("confirm")}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* End Shift Dialog */}
            <Dialog open={isEndModalOpen} onOpenChange={setIsEndModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="text-destructive flex items-center gap-2">
                            <AlertCircle className="w-5 h-5" />
                            {t("endShift")}
                        </DialogTitle>
                        <DialogDescription>{t("endShiftWarning")}</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="bg-muted/50 p-4 rounded-xl flex items-center justify-between mb-4">
                            <span className="text-sm font-medium text-muted-foreground">{t("expectedCash")}:</span>
                            <span className="text-xl font-bold">LE {expectedCash.toLocaleString()}</span>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="actual_cash">{t("actualCash")}</Label>
                            <Input
                                id="actual_cash"
                                type="number"
                                value={actualCash}
                                placeholder="0"
                                onChange={(e) => setActualCash(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="notes">{t("notes")}</Label>
                            <Input
                                id="notes"
                                value={endNotes}
                                placeholder="..."
                                onChange={(e) => setEndNotes(e.target.value)}
                            />
                        </div>

                        {actualCash && (
                            <div className={cn(
                                "p-3 rounded-lg flex items-center gap-2 text-sm",
                                parseFloat(actualCash) - expectedCash >= 0 ? "bg-green-500/10 text-green-600" : "bg-red-500/10 text-red-600"
                            )}>
                                {parseFloat(actualCash) - expectedCash >= 0 ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                                <span>
                                    {t("difference")}: LE {(parseFloat(actualCash) - expectedCash).toLocaleString()}
                                    ({parseFloat(actualCash) - expectedCash >= 0 ? t("overage") : t("shortage")})
                                </span>
                            </div>
                        )}
                    </div>
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setIsEndModalOpen(false)} disabled={isEnding}>{t("cancel")}</Button>
                        <Button variant="destructive" onClick={handleEndShift} loading={isEnding} disabled={!actualCash}>
                            {t("endShift")}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Record Expense Dialog */}
            <Dialog open={isExpenseModalOpen} onOpenChange={setIsExpenseModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t("recordExpense")}</DialogTitle>
                        <DialogDescription>{t("recordAnyOutboundCashPaymentsFromTheSafe")}</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="exp_desc">{t("expenseDescription")}</Label>
                            <Input
                                id="exp_desc"
                                value={expenseDesc}
                                onChange={(e) => setExpenseDesc(e.target.value)}
                                placeholder="e.g. Electricity bill, Cleaning supplies"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="exp_category">{t("category")}</Label>
                            <Select value={expenseCategory} onValueChange={setExpenseCategory}>
                                <SelectTrigger id="exp_category">
                                    <SelectValue placeholder={t("selectCategory") || "Select category"} />
                                </SelectTrigger>
                                <SelectContent>
                                    {categories.map((cat) => (
                                        <SelectItem key={cat} value={cat}>
                                            {t(cat) || cat}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="exp_amount">{t("expenseAmount")}</Label>
                            <Input
                                id="exp_amount"
                                type="number"
                                value={expenseAmount}
                                onChange={(e) => setExpenseAmount(e.target.value)}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => {
                            setIsExpenseModalOpen(false)
                            setEditingExpenseId(null)
                            setExpenseDesc("")
                            setExpenseAmount("")
                        }} disabled={isRecording || isUpdating}>{t("cancel")}</Button>
                        <Button onClick={editingExpenseId ? handleUpdateExpense : handleRecordExpense} loading={isRecording || isUpdating} disabled={!expenseDesc || !expenseAmount}>
                            {editingExpenseId ? t("confirm") : t("record")}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Sell Product Dialog */}
            <Dialog open={isSellModalOpen} onOpenChange={(open) => { if (!open) setIsSellModalOpen(false) }}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-xl">
                            <ShoppingCart className="w-5 h-5 text-emerald-500" />
                            {t("sellProduct")}
                        </DialogTitle>
                        <DialogDescription>{t("sellProductDesc")}</DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label>{t("selectProduct")}</Label>
                            <Select value={selectedProductId} onValueChange={setSelectedProductId}>
                                <SelectTrigger>
                                    <SelectValue placeholder={t("chooseProduct")} />
                                </SelectTrigger>
                                <SelectContent>
                                    {availableProducts.map(p => (
                                        <SelectItem key={p._id} value={p._id}>
                                            <span className="flex items-center justify-between gap-4 w-full">
                                                <span>{dir === 'rtl' ? (p.name_ar || p.name) : p.name}</span>
                                                <span className="text-xs font-bold text-primary">{p.price} {dir === 'rtl' ? 'ج.م' : 'LE'}</span>
                                            </span>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {selectedProductId && (() => {
                            const sp = availableProducts.find(p => p._id === selectedProductId)
                            if (!sp) return null
                            const qty = parseInt(sellQuantity) || 1
                            return (
                                <div className="bg-emerald-50/50 dark:bg-emerald-950/20 rounded-xl p-4 space-y-2">
                                    <div className="flex justify-between text-sm">
                                        <span className="text-muted-foreground">{t("unitPrice")}:</span>
                                        <span className="font-bold">{sp.price} {dir === 'rtl' ? 'ج.م' : 'LE'}</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-muted-foreground">{t("stock")}:</span>
                                        <span className="font-medium">{sp.stock === -1 ? t("unlimited") : sp.stock}</span>
                                    </div>
                                    <div className="border-t my-2" />
                                    <div className="flex justify-between text-sm">
                                        <span className="font-semibold">{t("totalAmount")}:</span>
                                        <span className="text-lg font-bold text-emerald-600">{(sp.price * qty).toLocaleString()} {dir === 'rtl' ? 'ج.م' : 'LE'}</span>
                                    </div>
                                </div>
                            )
                        })()}

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="sell-qty">{t("quantity")}</Label>
                                <Input
                                    id="sell-qty"
                                    type="number"
                                    value={sellQuantity}
                                    onChange={(e) => setSellQuantity(e.target.value)}
                                    min={1}
                                    className="text-lg font-bold"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>{t("paymentMethod")}</Label>
                                <Select value={sellPaymentMethod} onValueChange={setSellPaymentMethod}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="cash">{t("cashMethod")}</SelectItem>
                                        <SelectItem value="bank_transfer">{t("bankTransferMethod")}</SelectItem>
                                        <SelectItem value="mobile_wallet">{t("mobileWalletMethod")}</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="sell-notes">
                                {t("notes")} <span className="text-muted-foreground font-normal">({t("optional")})</span>
                            </Label>
                            <Input
                                id="sell-notes"
                                value={sellNotes}
                                onChange={(e) => setSellNotes(e.target.value)}
                                placeholder="..."
                            />
                        </div>
                    </div>

                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button variant="ghost" onClick={() => setIsSellModalOpen(false)} disabled={isSelling}>
                            {t("cancel")}
                        </Button>
                        <Button
                            className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2 px-6"
                            disabled={!selectedProductId || isSelling || parseInt(sellQuantity) < 1}
                            onClick={handleSellProduct}
                        >
                            {isSelling ? (
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            ) : (
                                <>
                                    <ShoppingCart className="w-4 h-4" />
                                    {t("confirmSale")}
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
