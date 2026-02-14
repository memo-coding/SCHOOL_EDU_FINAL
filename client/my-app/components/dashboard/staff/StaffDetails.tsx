"use client"

import { useState, useEffect } from "react"
import api from "@/lib/axios"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { useLanguage } from "@/context/LanguageContext"
import { LoadingSpinner } from "@/components/shared"
import { format } from "date-fns"
import { ar, enUS } from "date-fns/locale"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

interface StaffDetailsProps {
    staffId: string | null
    isOpen: boolean
    onClose: () => void
}

export function StaffDetails({ staffId, isOpen, onClose }: StaffDetailsProps) {
    const { t, language } = useLanguage()
    const [staff, setStaff] = useState<any>(null)
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        if (staffId && isOpen) {
            const fetchDetails = async () => {
                setLoading(true)
                try {
                    const res = await api.get(`/staff/${staffId}`)
                    if (res.data.success) {
                        setStaff(res.data.data)
                    }
                } catch (error) {
                    console.error("Failed to fetch staff details", error)
                } finally {
                    setLoading(false)
                }
            }
            fetchDetails()
        } else {
            setStaff(null)
        }
    }, [staffId, isOpen])

    if (!isOpen) return null

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{t("staffDetails") || "Staff Details"}</DialogTitle>
                </DialogHeader>

                {loading ? (
                    <div className="flex justify-center p-8">
                        <LoadingSpinner />
                    </div>
                ) : staff ? (
                    <Tabs defaultValue="info" className="w-full">
                        <TabsList className="grid w-full grid-cols-3">
                            <TabsTrigger value="info">{t("personalInfo") || "Personal Info"}</TabsTrigger>
                            <TabsTrigger value="attendance">{t("attendance") || "Attendance"}</TabsTrigger>
                            <TabsTrigger value="payroll">{t("payroll") || "Payroll"}</TabsTrigger>
                        </TabsList>

                        {/* Personal Info Tab */}
                        <TabsContent value="info" className="space-y-4 py-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border p-4 rounded-md">
                                <div>
                                    <h3 className="font-semibold text-sm text-muted-foreground">{t("fullName")}</h3>
                                    <p className="text-lg font-medium">
                                        {staff.staff.user_id?.personal_info?.first_name} {staff.staff.user_id?.personal_info?.last_name}
                                    </p>
                                </div>
                                <div>
                                    <h3 className="font-semibold text-sm text-muted-foreground">{t("staffCode")}</h3>
                                    <p className="font-mono">{staff.staff.staff_code}</p>
                                </div>
                                <div>
                                    <h3 className="font-semibold text-sm text-muted-foreground">{t("jobTitle")}</h3>
                                    <p>{staff.staff.job_title}</p>
                                </div>
                                <div>
                                    <h3 className="font-semibold text-sm text-muted-foreground">{t("department")}</h3>
                                    <Badge variant="outline">{staff.staff.department}</Badge>
                                </div>
                                <div>
                                    <h3 className="font-semibold text-sm text-muted-foreground">{t("status")}</h3>
                                    <Badge variant={staff.staff.status === 'active' ? 'default' : 'secondary'}>
                                        {t(staff.staff.status) || staff.staff.status}
                                    </Badge>
                                </div>
                                <div>
                                    <h3 className="font-semibold text-sm text-muted-foreground">{t("contractType")}</h3>
                                    <p>{t(staff.staff.contract_type) || staff.staff.contract_type}</p>
                                </div>
                                <div>
                                    <h3 className="font-semibold text-sm text-muted-foreground">{t("basicSalary")}</h3>
                                    <p className="font-mono">{staff.staff.basic_salary?.toLocaleString()}</p>
                                </div>
                                <div>
                                    <h3 className="font-semibold text-sm text-muted-foreground">{t("allowances")}</h3>
                                    <p className="font-mono">{staff.staff.allowances?.toLocaleString()}</p>
                                </div>
                                <div>
                                    <h3 className="font-semibold text-sm text-muted-foreground">{t("employmentDate")}</h3>
                                    <p>{staff.staff.employment_date && format(new Date(staff.staff.employment_date), "PP", {
                                        locale: language === 'ar' ? ar : enUS
                                    })}</p>
                                </div>
                            </div>

                            {staff.staff.bank_info && (
                                <div className="border p-4 rounded-md mt-4">
                                    <h3 className="font-medium mb-3">{t("bankInfo")}</h3>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div>
                                            <span className="text-sm text-muted-foreground">{t("bankName")}: </span>
                                            <span>{staff.staff.bank_info.bank_name}</span>
                                        </div>
                                        <div>
                                            <span className="text-sm text-muted-foreground">{t("accountNumber")}: </span>
                                            <span>{staff.staff.bank_info.account_number}</span>
                                        </div>
                                        <div>
                                            <span className="text-sm text-muted-foreground">{t("branch")}: </span>
                                            <span>{staff.staff.bank_info.branch}</span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </TabsContent>

                        {/* Attendance Tab */}
                        <TabsContent value="attendance" className="py-4">
                            <div className="rounded-md border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>{t("date")}</TableHead>
                                            <TableHead>{t("checkIn")}</TableHead>
                                            <TableHead>{t("checkOut")}</TableHead>
                                            <TableHead>{t("status")}</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {!staff.history?.attendance?.length ? (
                                            <TableRow>
                                                <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                                                    {t("noAttendanceRecords")}
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            staff.history.attendance.map((record: any) => (
                                                <TableRow key={record._id}>
                                                    <TableCell>
                                                        {format(new Date(record.date), "PP", { locale: language === 'ar' ? ar : enUS })}
                                                    </TableCell>
                                                    <TableCell>{record.check_in || "-"}</TableCell>
                                                    <TableCell>{record.check_out || "-"}</TableCell>
                                                    <TableCell>
                                                        <Badge variant="outline">{t(record.status) || record.status}</Badge>
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </TabsContent>

                        {/* Payroll Tab */}
                        <TabsContent value="payroll" className="py-4">
                            <div className="rounded-md border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>{t("period")}</TableHead>
                                            <TableHead className="text-right">{t("baseSalary")}</TableHead>
                                            <TableHead className="text-right">{t("netSalary")}</TableHead>
                                            <TableHead>{t("status")}</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {!staff.history?.payrolls?.length ? (
                                            <TableRow>
                                                <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                                                    {t("noPayrollRecords")}
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            staff.history.payrolls.map((payroll: any) => (
                                                <TableRow key={payroll._id}>
                                                    <TableCell>
                                                        {payroll.month}/{payroll.year}
                                                    </TableCell>
                                                    <TableCell className="text-right font-mono">
                                                        {payroll.base_salary.toLocaleString()}
                                                    </TableCell>
                                                    <TableCell className="text-right font-mono font-bold">
                                                        {payroll.net_salary.toLocaleString()}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge variant={payroll.status === 'paid' ? 'default' : 'secondary'}>
                                                            {t(payroll.status) || payroll.status}
                                                        </Badge>
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </TabsContent>
                    </Tabs>
                ) : (
                    <div className="text-center text-muted-foreground p-8">
                        {t("staffNotFound")}
                    </div>
                )}
            </DialogContent>
        </Dialog>
    )
}
