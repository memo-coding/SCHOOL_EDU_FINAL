"use client"

import { useState, useEffect } from "react"
import api from "@/lib/axios"
import { useLanguage } from "@/context/LanguageContext"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { AlertTriangle, Calendar, User, Wallet, TrendingDown, ClipboardList, ArrowLeft, Info, Search } from "lucide-react"
import { format } from "date-fns"
import { LoadingSpinner } from "@/components/shared"
import { useRouter } from "next/navigation"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import { Input } from "@/components/ui/input"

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
    actual_cash: number;
    expected_cash: number;
    difference: number;
    status: string;
    notes?: string;
    is_flagged: boolean;
    flag_reason?: string;
    expenses: { description: string; amount: number; time: string; category?: string }[];
}

export default function FlaggedShiftsPage() {
    const { t, dir } = useLanguage()
    const router = useRouter()
    const [shifts, setShifts] = useState<Shift[]>([])
    const [loading, setLoading] = useState(true)
    const [searchTerm, setSearchTerm] = useState("")

    useEffect(() => {
        fetchFlaggedShifts()
    }, [])

    const fetchFlaggedShifts = async () => {
        try {
            const res = await api.get("/finance/shifts/flagged")
            if (res.data.success) {
                setShifts(res.data.data)
            }
        } catch (error) {
            console.error("Failed to fetch flagged shifts", error)
        } finally {
            setLoading(false)
        }
    }

    const filteredShifts = shifts.filter(shift =>
        shift.employee_id?.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        shift.employee_id?.personal_info?.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        shift.employee_id?.personal_info?.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        shift.flag_reason?.toLowerCase().includes(searchTerm.toLowerCase())
    )

    if (loading) return <div className="flex justify-center p-12"><LoadingSpinner /></div>

    return (
        <div className="p-4 md:p-8 space-y-8" dir={dir}>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <Button variant="ghost" className="mb-4" onClick={() => router.back()}>
                        <ArrowLeft className="h-4 w-4 me-2" />
                        {t("back")}
                    </Button>
                    <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
                        <AlertTriangle className="h-8 w-8 text-destructive" />
                        {t("flaggedShifts") || "Flagged Shifts"}
                    </h1>
                    <CardDescription>{t("flaggedShiftsDesc") || "Shifts requiring review due to high discrepancies or unusual expenses"}</CardDescription>
                </div>

                <div className="relative w-full md:w-64">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder={t("searchShifts") || "Search shifts..."}
                        className="pl-8"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </div>

            <Card className="rounded-2xl border-2 border-destructive/20 shadow-lg overflow-hidden">
                <CardHeader className="bg-destructive/5 border-b border-destructive/10">
                    <CardTitle className="text-lg font-bold flex items-center gap-2 text-destructive">
                        <ClipboardList className="w-5 h-5" />
                        {t("shiftsRequiringAttention") || "Shifts Requiring Attention"}
                        <Badge variant="destructive" className="ml-2">
                            {filteredShifts.length}
                        </Badge>
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{t("date")}</TableHead>
                                <TableHead>{t("employee")}</TableHead>
                                <TableHead>{t("flagReason") || "Reason for Flag"}</TableHead>
                                <TableHead>{t("difference")}</TableHead>
                                <TableHead>{t("expenses")}</TableHead>
                                <TableHead className="text-right">{t("actions")}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredShifts.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center py-16 text-muted-foreground">
                                        <div className="flex flex-col items-center gap-2">
                                            <Wallet className="h-12 w-12 opacity-20" />
                                            <p>{t("noFlaggedShiftsFound") || "No flagged shifts found."}</p>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredShifts.map((shift) => (
                                    <TableRow key={shift._id} className="hover:bg-muted/30 transition-colors">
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
                                            <div className="flex items-center gap-2 text-destructive max-w-[300px]">
                                                <AlertTriangle className="h-4 w-4 shrink-0" />
                                                <span className="text-sm font-medium leading-tight">{shift.flag_reason || "Flagged for review"}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant={(shift.difference || 0) === 0 ? "outline" : "destructive"} className="font-black">
                                                {(shift.difference || 0) > 0 ? "+" : ""}{(shift.difference || 0).toLocaleString()} EGP
                                            </Badge>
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
                                                                {t("expenseDetails")}
                                                            </h4>
                                                            <Badge variant="outline" className="text-[10px]">
                                                                {shift.expenses.length} {t("items")}
                                                            </Badge>
                                                        </div>
                                                        {shift.expenses.length === 0 ? (
                                                            <p className="text-xs text-muted-foreground py-4 text-center">
                                                                {t("noExpenses")}
                                                            </p>
                                                        ) : (
                                                            <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
                                                                {shift.expenses.map((exp, i) => (
                                                                    <div key={i} className="flex justify-between items-start text-xs p-2 hover:bg-muted/30 rounded-md border border-transparent hover:border-border transition-all">
                                                                        <div className="flex flex-col gap-0.5">
                                                                            <span className="font-semibold">{exp.description}</span>
                                                                            <div className="flex items-center gap-2">
                                                                                <span className="text-[10px] text-muted-foreground">{format(new Date(exp.time), "HH:mm")}</span>
                                                                                {exp.category && (
                                                                                    <Badge variant="outline" className="text-[8px] h-3 px-1">
                                                                                        {exp.category}
                                                                                    </Badge>
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                        <span className="font-bold text-red-500 bg-red-50 px-1.5 py-0.5 rounded">
                                                                            -{exp.amount.toLocaleString()}
                                                                        </span>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                </PopoverContent>
                                            </Popover>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="outline" size="sm" className="h-8" onClick={() => router.push(`/dashboard/finance/history?shift=${shift._id}`)}>
                                                {t("viewDetails") || "Details"}
                                            </Button>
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
