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
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useLanguage } from "@/context/LanguageContext"
import { Calendar, CheckCircle2, XCircle, Clock, Plus } from "lucide-react"
import { LoadingSpinner } from "@/components/shared"
import { Card, CardContent } from "@/components/ui/card"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { RecordAttendanceDialog } from "./RecordAttendanceDialog"

interface AttendanceRecord {
    _id: string
    date: string
    check_in: string
    check_out: string
    status: string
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

// In staffAttendanceController.js:
// .populate('staff_id', 'staff_code job_title department')
// This means we only get code, job_title, department. We don't get the name (which is in user_id).
// For now I'll display Staff Code. If user wants name, I'd need to update controller.
// I'll stick to Staff Code for now or update controller later if needed.

export function StaffAttendance() {
    const { t, language } = useLanguage()
    const [logs, setLogs] = useState<AttendanceRecord[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isRecordOpen, setIsRecordOpen] = useState(false)
    const [statusFilter, setStatusFilter] = useState<string>("all")

    const fetchLogs = useCallback(async () => {
        try {
            setIsLoading(true)
            const queryParam = statusFilter !== "all" ? `?status=${statusFilter}` : ""
            const res = await api.get(`/staff/attendance/logs${queryParam}`)
            if (res.data.success) {
                setLogs(res.data.data)
            }
        } catch (error) {
            console.error("Failed to fetch attendance", error)
        } finally {
            setIsLoading(false)
        }
    }, [statusFilter])

    useEffect(() => {
        fetchLogs()
    }, [fetchLogs, statusFilter])

    if (isLoading) return <div className="p-8 flex justify-center"><LoadingSpinner /></div>

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'present': return <Badge className="bg-green-500/10 text-green-500 dark:text-green-400 hover:bg-green-500/20">{t("present") || "Present"}</Badge>
            case 'absent': return <Badge className="bg-red-500/10 text-red-500 dark:text-red-400 hover:bg-red-500/20">{t("absent") || "Absent"}</Badge>
            case 'late': return <Badge className="bg-yellow-500/10 text-yellow-500 dark:text-yellow-400 hover:bg-yellow-500/20">{t("late") || "Late"}</Badge>
            case 'early_leave': return <Badge className="bg-orange-500/10 text-orange-500 dark:text-orange-400 hover:bg-orange-500/20">{t("earlyLeave") || "Early Leave"}</Badge>
            default: return <Badge variant="outline">{status}</Badge>
        }
    }

    return (
        <div className="space-y-4">

            <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium">{t("recentAttendance") || "Recent Attendance"}</h3>
                <div className="flex gap-2 items-center">
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder={t("allStatuses") || "All Statuses"} />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">{t("allStatuses") || "All Statuses"}</SelectItem>
                            <SelectItem value="present">{t("present") || "Present"}</SelectItem>
                            <SelectItem value="absent">{t("absent") || "Absent"}</SelectItem>
                            <SelectItem value="late">{t("late") || "Late"}</SelectItem>
                            <SelectItem value="early_leave">{t("earlyLeave") || "Early Leave"}</SelectItem>
                        </SelectContent>
                    </Select>
                    <Button onClick={() => setIsRecordOpen(true)}>
                        <Plus className="w-4 h-4 mr-2" />
                        {t("recordAttendance") || "Record Attendance"}
                    </Button>
                    <Button variant="outline" size="sm">
                        <Calendar className="w-4 h-4 mr-2" />
                        {t("filterDate") || "Filter Date"}
                    </Button>
                </div>
            </div>

            <Dialog open={isRecordOpen} onOpenChange={setIsRecordOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t("recordAttendance") || "Record Attendance"}</DialogTitle>
                    </DialogHeader>
                    <RecordAttendanceDialog
                        onSuccess={() => {
                            setIsRecordOpen(false)
                            fetchLogs()
                        }}
                        onCancel={() => setIsRecordOpen(false)}
                    />
                </DialogContent>
            </Dialog>

            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>{t("date") || "Date"}</TableHead>
                            <TableHead>{t("staffCode") || "Staff Code"}</TableHead>
                            <TableHead>{t("checkIn") || "Check In"}</TableHead>
                            <TableHead>{t("checkOut") || "Check Out"}</TableHead>
                            <TableHead>{t("status") || "Status"}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {logs.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                                    {t("noData")}
                                </TableCell>
                            </TableRow>
                        ) : (
                            logs.map((log) => (
                                <TableRow key={log._id}>
                                    <TableCell>
                                        {new Date(log.date).toLocaleDateString(language === 'ar' ? 'ar-EG' : 'en-US')}
                                    </TableCell>
                                    <TableCell className="font-medium">
                                        <div className="flex flex-col">
                                            <span>
                                                {log.staff_id?.user_id?.personal_info?.first_name} {log.staff_id?.user_id?.personal_info?.last_name}
                                            </span>
                                            <span className="text-xs text-muted-foreground">{log.staff_id?.staff_code} - {log.staff_id?.job_title}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-1">
                                            <Clock className="w-3 h-3 text-muted-foreground" />
                                            {log.check_in || "-"}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-1">
                                            <Clock className="w-3 h-3 text-muted-foreground" />
                                            {log.check_out || "-"}
                                        </div>
                                    </TableCell>
                                    <TableCell>{getStatusBadge(log.status)}</TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    )
}
