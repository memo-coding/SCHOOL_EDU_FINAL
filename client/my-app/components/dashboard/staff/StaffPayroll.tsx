"use client"

import { useState, useEffect, useCallback } from "react"
import api from "@/lib/axios"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useLanguage } from "@/context/LanguageContext"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Receipt, Plus, Play, CheckCircle, Clock, AlertTriangle, DollarSign, Users } from "lucide-react"
import { LoadingSpinner } from "@/components/shared"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { AddAdjustmentDialog } from "./AddAdjustmentDialog"
import { GeneratePayrollDialog } from "./GeneratePayrollDialog"
import { toast } from "sonner"

interface PayrollRecord {
    _id: string
    month: number
    year: number
    base_salary: number
    total_bonuses: number
    total_penalties: number
    absent_deductions: number
    net_salary: number
    status: 'pending' | 'paid' | 'cancelled'
    payment_date?: string
    staff_id: {
        staff_code: string
        job_title: string
        user_id?: {
            personal_info?: {
                first_name: string
                last_name: string
            }
        }
    }
}

export function StaffPayroll() {
    const { t, language } = useLanguage()
    const [payrolls, setPayrolls] = useState<PayrollRecord[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isAdjustmentOpen, setIsAdjustmentOpen] = useState(false)
    const [isGenerateOpen, setIsGenerateOpen] = useState(false)
    const [statusFilter, setStatusFilter] = useState("")
    const [unpaidSummary, setUnpaidSummary] = useState<{ total_unpaid: number; count: number } | null>(null)

    const fetchPayrolls = useCallback(async () => {
        try {
            setIsLoading(true)
            const params: Record<string, string> = {}
            if (statusFilter) params.status = statusFilter
            const res = await api.get("/staff/payroll/history", { params })
            if (res.data.success) {
                setPayrolls(res.data.data)
            }
        } catch (error) {
            console.error("Failed to fetch payroll", error)
        } finally {
            setIsLoading(false)
        }
    }, [statusFilter])

    const fetchUnpaidSummary = useCallback(async () => {
        try {
            const res = await api.get("/staff/payroll/unpaid-summary")
            if (res.data.success) {
                setUnpaidSummary(res.data.data)
            }
        } catch { /* ignore */ }
    }, [])

    useEffect(() => {
        fetchPayrolls()
        fetchUnpaidSummary()
    }, [fetchPayrolls, fetchUnpaidSummary])

    const handleMarkAsPaid = async (id: string) => {
        try {
            const res = await api.put(`/staff/payroll/${id}`, { status: 'paid' })
            if (res.data.success) {
                toast.success(t("success"))
                fetchPayrolls()
            }
        } catch (error) {
            console.error("Failed to update payroll status", error)
            toast.error(t("error"))
        }
    }

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'paid': return <Badge className="bg-green-500/10 text-green-500 dark:text-green-400 hover:bg-green-500/20">{t("paid")}</Badge>
            case 'pending': return <Badge className="bg-yellow-500/10 text-yellow-500 dark:text-yellow-400 hover:bg-yellow-500/20">{t("unpaid")}</Badge>
            case 'cancelled': return <Badge variant="outline">{status}</Badge>
            default: return <Badge variant="outline">{status}</Badge>
        }
    }

    if (isLoading && payrolls.length === 0) return <div className="p-8 flex justify-center"><LoadingSpinner /></div>

    return (
        <div className="space-y-4">
            {unpaidSummary && unpaidSummary.count > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card className="border-yellow-200 bg-yellow-50/50 dark:bg-yellow-950/10 dark:border-yellow-900">
                        <CardHeader className="pb-2 flex flex-row items-center justify-between">
                            <CardTitle className="text-sm font-medium">{language === 'ar' ? 'الرواتب غير المدفوعة' : 'Unpaid Salaries'}</CardTitle>
                            <AlertTriangle className="h-4 w-4 text-yellow-600" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-yellow-600">{unpaidSummary.count}</div>
                            <p className="text-xs text-muted-foreground">{language === 'ar' ? 'موظف بانتظار الدفع' : 'Employees awaiting payment'}</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2 flex flex-row items-center justify-between">
                            <CardTitle className="text-sm font-medium">{language === 'ar' ? 'إجمالي المستحق' : 'Total Due'}</CardTitle>
                            <DollarSign className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">${unpaidSummary.total_unpaid.toLocaleString()}</div>
                            <p className="text-xs text-muted-foreground">{language === 'ar' ? 'قيمة الرواتب غير المدفوعة' : 'Total unpaid salary amount'}</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2 flex flex-row items-center justify-between">
                            <CardTitle className="text-sm font-medium">{language === 'ar' ? 'إجمالي الرواتب' : 'Total Payrolls'}</CardTitle>
                            <Users className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{payrolls.length}</div>
                            <p className="text-xs text-muted-foreground">{language === 'ar' ? 'سجل رواتب' : 'Payroll records'}</p>
                        </CardContent>
                    </Card>
                </div>
            )}

            <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium">{t("payrollHistory")}</h3>
                <div className="flex gap-2">
                    <Select value={statusFilter} onValueChange={v => setStatusFilter(v)}>
                        <SelectTrigger className="w-36">
                            <SelectValue placeholder={language === 'ar' ? 'الكل' : 'All Status'} />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="">{language === 'ar' ? 'الكل' : 'All'}</SelectItem>
                            <SelectItem value="pending">{language === 'ar' ? 'غير مدفوع' : 'Unpaid'}</SelectItem>
                            <SelectItem value="paid">{language === 'ar' ? 'مدفوع' : 'Paid'}</SelectItem>
                            <SelectItem value="cancelled">{language === 'ar' ? 'ملغي' : 'Cancelled'}</SelectItem>
                        </SelectContent>
                    </Select>
                    <Button variant="outline" onClick={() => setIsAdjustmentOpen(true)}>
                        <Plus className="w-4 h-4 mr-2" />
                        {t("addAdjustment")}
                    </Button>
                    <Button onClick={() => setIsGenerateOpen(true)}>
                        <Play className="w-4 h-4 mr-2" />
                        {t("generatePayroll")}
                    </Button>
                </div>
            </div>

            <Dialog open={isAdjustmentOpen} onOpenChange={setIsAdjustmentOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t("addAdjustment")}</DialogTitle>
                    </DialogHeader>
                    <AddAdjustmentDialog
                        onSuccess={() => {
                            setIsAdjustmentOpen(false)
                            fetchPayrolls()
                        }}
                        onCancel={() => setIsAdjustmentOpen(false)}
                    />
                </DialogContent>
            </Dialog>

            <Dialog open={isGenerateOpen} onOpenChange={setIsGenerateOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t("generatePayroll")}</DialogTitle>
                    </DialogHeader>
                    <GeneratePayrollDialog
                        onSuccess={() => {
                            setIsGenerateOpen(false)
                            fetchPayrolls()
                        }}
                        onCancel={() => setIsGenerateOpen(false)}
                    />
                </DialogContent>
            </Dialog>

            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>{t("staffMember")}</TableHead>
                            <TableHead>{t("period")}</TableHead>
                            <TableHead>{t("basicSalary")}</TableHead>
                            <TableHead>{t("bonus")}/{t("penalty")}</TableHead>
                            <TableHead>{t("absentDeductions")}</TableHead>
                            <TableHead>{t("netSalary")}</TableHead>
                            <TableHead>{t("status")}</TableHead>
                            <TableHead className="text-right">{t("actions") || "Actions"}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {payrolls.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                                    {t("noData")}
                                </TableCell>
                            </TableRow>
                        ) : (
                            payrolls.map((payroll) => (
                                <TableRow key={payroll._id}>
                                    <TableCell>
                                        <div className="flex flex-col">
                                            <span className="font-medium">
                                                {payroll.staff_id?.user_id?.personal_info?.first_name
                                                    ? `${payroll.staff_id.user_id.personal_info.first_name} ${payroll.staff_id.user_id.personal_info.last_name || ""}`
                                                    : (payroll.staff_id?.staff_code || t("unknown"))}
                                            </span>
                                            <span className="text-xs text-muted-foreground">{payroll.staff_id?.staff_code}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        {payroll.month}/{payroll.year}
                                    </TableCell>
                                    <TableCell>${payroll.base_salary.toLocaleString()}</TableCell>
                                    <TableCell>
                                        <div className="text-xs">
                                            <div className="text-green-500">+{payroll.total_bonuses}</div>
                                            <div className="text-red-500">-{payroll.total_penalties}</div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-red-500">-${payroll.absent_deductions}</TableCell>
                                    <TableCell className="font-bold">${payroll.net_salary.toLocaleString()}</TableCell>
                                    <TableCell>{getStatusBadge(payroll.status)}</TableCell>
                                    <TableCell className="text-right">
                                        {payroll.status === 'pending' && (
                                            <Button size="sm" variant="ghost" onClick={() => handleMarkAsPaid(payroll._id)}>
                                                <CheckCircle className="w-4 h-4 mr-1" />
                                                {t("markPaid") || "Paid"}
                                            </Button>
                                        )}
                                        {payroll.status === 'paid' && (
                                            <div className="text-xs text-muted-foreground flex items-center justify-end gap-1">
                                                <Clock className="w-3 h-3" />
                                                {payroll.payment_date ? new Date(payroll.payment_date).toLocaleDateString() : '-'}
                                            </div>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    )
}
