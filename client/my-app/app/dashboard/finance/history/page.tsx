"use client"

import { useState, useEffect } from "react"
import api from "@/lib/axios"
import { useLanguage } from "@/context/LanguageContext"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { History, Calendar, User, Wallet, TrendingDown, ClipboardList, ArrowLeft } from "lucide-react"
import { format } from "date-fns"
import { LoadingSpinner } from "@/components/shared/LoadingSpinner"
import { useRouter } from "next/navigation"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import { Info, AlertCircle, AlertTriangle } from "lucide-react"

interface Shift {
    _id: string;
    employee_id: {
        username: string;
        personal_info: {
            first_name: string;
            last_name: string;
        }
    };
    start_time: string;
    end_time: string;
    initial_cash: number;
    cash_collected: number;
    bank_transfer_collected: number;
    mobile_wallet_collected: number;
    actual_cash: number;
    expected_cash: number;
    difference: number;
    status: string;
    notes?: string;
    is_flagged?: boolean;
    flag_reason?: string;
    expenses: { description: string; amount: number; time: string }[];
}

export default function ShiftHistoryPage() {
    const { t, dir } = useLanguage()
    const router = useRouter()
    const [shifts, setShifts] = useState<Shift[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchShifts()
    }, [])

    const fetchShifts = async () => {
        try {
            const res = await api.get("/finance/shifts/history")
            if (res.data.success) {
                setShifts(res.data.data)
            }
        } catch (error) {
            console.error("Failed to fetch shifts", error)
        } finally {
            setLoading(false)
        }
    }

    if (loading) return <div className="flex justify-center p-12"><LoadingSpinner /></div>

    return (
        <div className="p-4 md:p-8 space-y-8" dir={dir}>
            <div className="flex items-center justify-between">
                <div>
                    <Button variant="ghost" className="mb-4" onClick={() => router.back()}>
                        <ArrowLeft className="h-4 w-4 me-2" />
                        {t("back")}
                    </Button>
                    <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
                        <History className="h-8 w-8 text-primary" />
                        {t("shiftHistory") || "Shift History"}
                    </h1>
                    <CardDescription>{t("shiftHistoryDesc") || "Historical record of all closed financial shifts"}</CardDescription>
                </div>
            </div>

            <Card className="rounded-2xl border-2 shadow-sm">
                <CardHeader className="bg-muted/30 border-b">
                    <CardTitle className="text-lg font-bold flex items-center gap-2">
                        <ClipboardList className="w-5 h-5 text-primary" />
                        {t("closedShifts") || "Closed Shifts"}
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{t("date")}</TableHead>
                                <TableHead>{t("employee")}</TableHead>
                                <TableHead>{t("collected")}</TableHead>
                                <TableHead>{t("expenses")}</TableHead>
                                <TableHead>{t("expected")}</TableHead>
                                <TableHead>{t("actual")}</TableHead>
                                <TableHead>{t("difference")}</TableHead>
                                <TableHead>{t("status")}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {shifts.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                                        {t("noShiftsFound") || "No shifts found"}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                shifts.map((shift) => (
                                    <TableRow key={shift._id} className={shift.is_flagged ? "bg-destructive/5" : ""}>
                                        <TableCell>
                                            <div className="flex flex-col">
                                                <span className="font-bold">{shift.start_time ? format(new Date(shift.start_time), "dd/MM/yyyy HH:mm") : "---"}</span>
                                                {shift.end_time && (
                                                    <span className="text-xs text-muted-foreground">{format(new Date(shift.end_time), "HH:mm")}</span>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <User className="h-4 w-4 text-muted-foreground" />
                                                <div className="flex flex-col">
                                                    <span className="font-semibold">{shift.employee_id?.personal_info?.first_name} {shift.employee_id?.personal_info?.last_name}</span>
                                                    <span className="text-xs text-muted-foreground">@{shift.employee_id?.username}</span>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Popover>
                                                <PopoverTrigger asChild>
                                                    <Button variant="ghost" className="h-auto p-1 hover:bg-muted/50 rounded-lg group transition-all">
                                                        <div className="flex items-center gap-1 text-green-600 font-bold">
                                                            <Wallet className="h-3 w-3 group-hover:scale-110 transition-transform" />
                                                            {((shift.cash_collected || 0) + (shift.bank_transfer_collected || 0) + (shift.mobile_wallet_collected || 0)).toLocaleString()} EGP
                                                            <Info className="h-3 w-3 text-muted-foreground/50 group-hover:text-primary transition-colors ml-1" />
                                                        </div>
                                                    </Button>
                                                </PopoverTrigger>
                                                <PopoverContent className="w-80 p-4" align="center">
                                                    <div className="space-y-3">
                                                        <div className="flex items-center justify-between border-b pb-2">
                                                            <h4 className="font-bold text-sm flex items-center gap-2">
                                                                <Wallet className="h-4 w-4 text-green-600" />
                                                                {t("collectedBreakdown") || "Collected Breakdown"}
                                                            </h4>
                                                        </div>
                                                        <div className="space-y-2">
                                                            <div className="flex justify-between items-center text-xs">
                                                                <span className="text-muted-foreground">{t("cash") || "Cash"}</span>
                                                                <span className="font-bold">{(shift.cash_collected || 0).toLocaleString()} EGP</span>
                                                            </div>
                                                            <div className="flex justify-between items-center text-xs">
                                                                <span className="text-muted-foreground">{t("bankTransfer") || "Bank Transfer"}</span>
                                                                <span className="font-bold">{(shift.bank_transfer_collected || 0).toLocaleString()} EGP</span>
                                                            </div>
                                                            <div className="flex justify-between items-center text-xs">
                                                                <span className="text-muted-foreground">{t("mobileWallet") || "Mobile Wallet"}</span>
                                                                <span className="font-bold">{(shift.mobile_wallet_collected || 0).toLocaleString()} EGP</span>
                                                            </div>
                                                            <div className="border-t pt-2 mt-2 flex justify-between items-center">
                                                                <span className="text-xs font-bold">{t("total") || "Total"}</span>
                                                                <span className="text-sm font-black text-green-600">
                                                                    {((shift.cash_collected || 0) + (shift.bank_transfer_collected || 0) + (shift.mobile_wallet_collected || 0)).toLocaleString()} EGP
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </PopoverContent>
                                            </Popover>
                                        </TableCell>
                                        <TableCell>
                                            <Popover>
                                                <PopoverTrigger asChild>
                                                    <Button variant="ghost" className="h-auto p-1 hover:bg-muted/50 rounded-lg group transition-all">
                                                        <div className="flex items-center gap-1 text-red-500 font-bold">
                                                            <TrendingDown className="h-3 w-3 group-hover:scale-110 transition-transform" />
                                                            {shift.expenses.reduce((sum, e) => sum + e.amount, 0).toLocaleString()}
                                                            <Info className="h-3 w-3 text-muted-foreground/50 group-hover:text-primary transition-colors ml-1" />
                                                        </div>
                                                    </Button>
                                                </PopoverTrigger>
                                                <PopoverContent className="w-80 p-4" align="center">
                                                    <div className="space-y-3">
                                                        <div className="flex items-center justify-between border-b pb-2">
                                                            <h4 className="font-bold text-sm flex items-center gap-2">
                                                                <TrendingDown className="h-4 w-4 text-red-500" />
                                                                {t("expenseDetails") || "Expense Details"}
                                                            </h4>
                                                            <Badge variant="outline" className="text-[10px]">
                                                                {shift.expenses.length} {t("items") || "Items"}
                                                            </Badge>
                                                        </div>
                                                        {shift.expenses.length === 0 ? (
                                                            <p className="text-xs text-muted-foreground py-4 text-center">
                                                                {t("noExpenses") || "No expenses recorded for this shift."}
                                                            </p>
                                                        ) : (
                                                            <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
                                                                {shift.expenses.map((exp, i) => (
                                                                    <div key={i} className="flex justify-between items-start text-xs p-2 hover:bg-muted/30 rounded-md border border-transparent hover:border-border transition-all">
                                                                        <div className="flex flex-col gap-0.5">
                                                                            <span className="font-semibold text-foreground">{exp.description}</span>
                                                                            <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                                                                                <Calendar className="h-2.5 w-2.5" />
                                                                                {format(new Date(exp.time), "HH:mm")}
                                                                            </span>
                                                                        </div>
                                                                        <span className="font-bold text-red-500 bg-red-50 px-1.5 py-0.5 rounded">
                                                                            -{exp.amount.toLocaleString()}
                                                                        </span>
                                                                    </div>
                                                                ))}
                                                                <div className="border-t pt-2 mt-2 flex justify-between items-center px-2">
                                                                    <span className="text-xs font-bold">{t("total") || "Total"}</span>
                                                                    <span className="text-sm font-black text-red-600">
                                                                        {shift.expenses.reduce((sum, e) => sum + e.amount, 0).toLocaleString()} EGP
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                </PopoverContent>
                                            </Popover>
                                        </TableCell>
                                        <TableCell className="font-bold">{(shift.expected_cash || 0).toLocaleString()}</TableCell>
                                        <TableCell className="font-bold text-primary">{(shift.actual_cash || 0).toLocaleString()}</TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <Badge variant={(shift.difference || 0) === 0 ? "outline" : (shift.difference || 0) > 0 ? "success" : "destructive" as any} className="font-black">
                                                    {(shift.difference || 0) > 0 ? "+" : ""}{(shift.difference || 0).toLocaleString()}
                                                </Badge>
                                                {shift.is_flagged && (
                                                    <Popover>
                                                        <PopoverTrigger asChild>
                                                            <div className="cursor-help">
                                                                <AlertCircle className="h-4 w-4 text-destructive" />
                                                            </div>
                                                        </PopoverTrigger>
                                                        <PopoverContent className="w-64 p-3 bg-destructive text-destructive-foreground">
                                                            <div className="text-xs">
                                                                <p className="font-bold mb-1 flex items-center gap-1">
                                                                    <AlertTriangle className="h-3 w-3" />
                                                                    {t("flaggedForReview") || "Flagged for Review"}
                                                                </p>
                                                                <p>{shift.flag_reason}</p>
                                                            </div>
                                                        </PopoverContent>
                                                    </Popover>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="secondary" className="uppercase text-[10px] font-bold">
                                                {shift.status}
                                            </Badge>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    )
}
