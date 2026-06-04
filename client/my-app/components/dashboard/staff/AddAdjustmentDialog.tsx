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
    type: z.enum(['bonus', 'penalty']),
    amount: z.coerce.number().min(1, "Amount must be greater than 0"),
    reason: z.string().min(3, "Reason is required"),
    date: z.string().min(1, "Date is required"),
})

type FormValues = z.infer<typeof formSchema>

interface AddAdjustmentDialogProps {
    onSuccess: () => void
    onCancel: () => void
}

export function AddAdjustmentDialog({ onSuccess, onCancel }: AddAdjustmentDialogProps) {
    const { t } = useLanguage()
    const [staffList, setStaffList] = useState<any[]>([])
    const [isLoadingStaff, setIsLoadingStaff] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)

    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema) as any,
        defaultValues: {
            staff_id: "",
            type: "bonus",
            amount: 0,
            reason: "",
            date: new Date().toISOString().split('T')[0],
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
                toast.error(t("failedToFetchStaff"))
            } finally {
                setIsLoadingStaff(false)
            }
        }
        fetchStaff()
    }, [t])

    const onSubmit = async (values: FormValues) => {
        setIsSubmitting(true)
        try {
            const res = await api.post("/staff/adjustments", values)
            if (res.data.success) {
                toast.success(t("adjustmentApplied"))
                onSuccess()
            }
        } catch (error: any) {
            console.error("Failed to apply adjustment", error)
            toast.error(error.response?.data?.message || t("error"))
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <Form {...form}>
            {/* @ts-ignore */}
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                    control={form.control as any}
                    name="staff_id"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t("staffMember")}</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                    <SelectTrigger disabled={isLoadingStaff}>
                                        <SelectValue placeholder={isLoadingStaff ? t("loading") : t("selectStaff")} />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    {staffList.map((staff) => (
                                        <SelectItem key={staff._id} value={staff._id}>
                                            {staff.user_id?.personal_info?.first_name
                                                ? `${staff.user_id.personal_info.first_name} ${staff.user_id.personal_info.last_name || ""}`
                                                : staff.staff_code} ({staff.staff_code})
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
                        control={form.control as any}
                        name="type"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t("type")}</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                    <FormControl>
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        <SelectItem value="bonus">{t("bonus")}</SelectItem>
                                        <SelectItem value="penalty">{t("penalty")}</SelectItem>
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <FormField
                        control={form.control as any}
                        name="amount"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel>{t("amount")}</FormLabel>
                                <FormControl>
                                    <Input type="number" {...field} />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>

                <FormField
                    control={form.control as any}
                    name="date"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t("date")}</FormLabel>
                            <FormControl>
                                <Input type="date" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <FormField
                    control={form.control as any}
                    name="reason"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t("reason")}</FormLabel>
                            <FormControl>
                                <Textarea {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <div className="flex justify-end gap-2 pt-4">
                    <Button type="button" variant="outline" onClick={onCancel}>
                        {t("cancel")}
                    </Button>
                    <Button type="submit" disabled={isSubmitting}>
                        {isSubmitting && <LoadingSpinner size="sm" className="mr-2" />}
                        {t("save")}
                    </Button>
                </div>
            </form>
        </Form>
    )
}
