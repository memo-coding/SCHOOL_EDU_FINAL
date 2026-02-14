"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import api from "@/lib/axios"
import { Button } from "@/components/ui/button"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useLanguage } from "@/context/LanguageContext"
import { LoadingSpinner } from "@/components/shared"
import { toast } from "sonner"

const formSchema = z.object({
    staff_id: z.string().min(1, "Staff member is required"),
    date: z.string().min(1, "Date is required"),
    check_in: z.string().optional(),
    check_out: z.string().optional(),
    status: z.enum(['present', 'absent', 'late', 'early_leave', 'on_leave', 'holiday']),
    notes: z.string().optional(),
})

interface RecordAttendanceDialogProps {
    onSuccess: () => void
    onCancel: () => void
}

export function RecordAttendanceDialog({ onSuccess, onCancel }: RecordAttendanceDialogProps) {
    const { t, language } = useLanguage()
    const [staffList, setStaffList] = useState<any[]>([])
    const [isLoadingStaff, setIsLoadingStaff] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            staff_id: "",
            date: new Date().toISOString().split('T')[0],
            check_in: "",
            check_out: "",
            status: "present",
            notes: "",
        },
    })

    useEffect(() => {
        const fetchStaff = async () => {
            setIsLoadingStaff(true)
            try {
                const res = await api.get("/staff?status=active")
                if (res.data.success) {
                    setStaffList(res.data.data.staff)
                }
            } catch (error) {
                console.error("Failed to fetch staff list", error)
                toast.error(t("failedToFetchStaff") || "Failed to fetch staff list")
            } finally {
                setIsLoadingStaff(false)
            }
        }
        fetchStaff()
    }, [t])

    const onSubmit = async (values: z.infer<typeof formSchema>) => {
        setIsSubmitting(true)
        try {
            const res = await api.post("/staff/attendance/record", values)
            if (res.data.success) {
                toast.success(t("attendanceRecorded") || "Attendance recorded successfully")
                onSuccess()
            }
        } catch (error: any) {
            console.error("Failed to record attendance", error)
            toast.error(error.response?.data?.message || (t("failedToRecordAttendance") || "Failed to record attendance"))
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                    control={form.control}
                    name="staff_id"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t("staffMember") || "Staff Member"}</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                    <SelectTrigger disabled={isLoadingStaff}>
                                        <SelectValue placeholder={isLoadingStaff ? "Loading..." : (t("selectStaff") || "Select Staff")} />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    {staffList.map((staff) => (
                                        <SelectItem key={staff._id} value={staff._id}>
                                            {staff.staff_code} - {staff.user_id?.personal_info?.first_name} {staff.user_id?.personal_info?.last_name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                        control={form.control}
                        name="date"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t("date") || "Date"}</FormLabel>
                                <FormControl>
                                    <Input type="date" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="status"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t("status") || "Status"}</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl>
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        <SelectItem value="present">{t("present") || "Present"}</SelectItem>
                                        <SelectItem value="absent">{t("absent") || "Absent"}</SelectItem>
                                        <SelectItem value="late">{t("late") || "Late"}</SelectItem>
                                        <SelectItem value="early_leave">{t("earlyLeave") || "Early Leave"}</SelectItem>
                                        <SelectItem value="on_leave">{t("onLeave") || "On Leave"}</SelectItem>
                                        <SelectItem value="holiday">{t("holiday") || "Holiday"}</SelectItem>
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                        control={form.control}
                        name="check_in"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t("checkIn") || "Check In"}</FormLabel>
                                <FormControl>
                                    <Input type="time" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control}
                        name="check_out"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t("checkOut") || "Check Out"}</FormLabel>
                                <FormControl>
                                    <Input type="time" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>

                <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t("notes") || "Notes"}</FormLabel>
                            <FormControl>
                                <Textarea {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <div className="flex justify-end gap-2 pt-4">
                    <Button type="button" variant="outline" onClick={onCancel}>
                        {t("cancel") || "Cancel"}
                    </Button>
                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting && <LoadingSpinner size="sm" className="mr-2" />}
                        {t("save") || "Save"}
                    </Button>
                </div>
            </form>
        </Form>
    )
}
