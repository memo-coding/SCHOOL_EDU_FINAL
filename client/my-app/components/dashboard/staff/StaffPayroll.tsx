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
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useLanguage } from "@/context/LanguageContext"
import { Receipt, Plus, Play, CheckCircle, Clock } from "lucide-react"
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

    const fetchPayrolls = useCallback(async () => {
        try {
            setIsLoading(true)
            const res = await api.get("/staff/payroll/history")
            if (res.data.success) {
                setPayrolls(res.data.data)
            }
        } catch (error) {
            console.error("Failed to fetch payroll", error)
        } finally {
            setIsLoading(false)
        }
    }, [])

    useEffect(() => {
        fetchPayrolls()
    }, [fetchPayrolls])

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
            case 'paid': return <Badge className="bg-green-500/10 text-green-500 hover:bg-green-500/20">{t("paid")}</Badge>
            case 'pending': return <Badge className="bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20">{t("unpaid")}</Badge>
            case 'cancelled': return <Badge variant="outline">{status}</Badge>
            default: return <Badge variant="outline">{status}</Badge>
        }
    }

    if (isLoading) return <div className="p-8 flex justify-center"><LoadingSpinner /></div>

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium">{t("payrollHistory")}</h3>
                <div className="flex gap-2">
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
